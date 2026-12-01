import axios, { AxiosError } from "axios";
import { z } from "zod";
import { env } from "@/lib/env";
import { ValidationError, ExternalServiceError } from "@/lib/errors";
import { buildEnrichmentPrompt, resolveLanguagePromptName } from "../lib/prompts";
import { selectRankedTranslationsWithDetails } from "../lib/translation-ranking";
import type {
  AIEnrichmentResult,
  AIServiceOptions,
  EnrichmentLanguageOptions,
  ModelCandidate,
  VocabularyType,
} from "../types/ai";

/**
 * Ordered cascade of LLM models for enrichment.
 * Priority follows the pipeline specification:
 * 1. Groq / Qwen 3.8-27b (~0.5s primary)
 * 2. Groq / GPT-OSS 120b (~0.8s fast fallback)
 * 3. Gemini / gemini-3.5-flash-lite (cross-provider fallback)
 * 4. Groq / GPT-OSS 20b (fast secondary fallback)
 * 5. Gemini / gemini-3.1-flash-lite
 * 6. Gemini / gemma-4-31b-it
 * 7. Gemini / gemma-4-26b-a4b-it
 */
export const DEFAULT_AI_CASCADE: readonly ModelCandidate[] = [
  { id: "groq-qwen-3.8-27b", provider: "groq", model: "qwen/qwen3.8-27b", timeoutMs: 6000 },
  { id: "groq-gpt-oss-120b", provider: "groq", model: "openai/gpt-oss-120b", timeoutMs: 7000 },
  { id: "gemini-3.5-flash-lite", provider: "gemini", model: "gemini-3.5-flash-lite", timeoutMs: 8000 },
  { id: "groq-gpt-oss-20b", provider: "groq", model: "openai/gpt-oss-20b", timeoutMs: 7000 },
  { id: "gemini-3.1-flash-lite", provider: "gemini", model: "gemini-3.1-flash-lite", timeoutMs: 8000 },
  { id: "gemini-gemma-4-31b", provider: "gemini", model: "gemma-4-31b-it", timeoutMs: 8000 },
  { id: "gemini-gemma-4-26b", provider: "gemini", model: "gemma-4-26b-a4b-it", timeoutMs: 8000 },
] as const;

interface GroqChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

const contextExampleSchema = z.object({
  en: z.string().trim().min(1, "Source sentence is required"),
  ru: z.string().trim().min(1, "Translated sentence is required"),
});

const translationCandidateSchema = z.object({
  text: z.string().trim().min(1),
  popularity: z.coerce.number().min(1).max(10),
  accuracy: z.coerce.number().min(1).max(10),
});

const cefrEnum = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);

export const aiEnrichmentResponseSchema = z.object({
  word: z.string().trim().min(1),
  ipa: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  translation: z.string().trim().optional(),
  translations: z.array(translationCandidateSchema).optional(),
  cefr: z
    .string()
    .trim()
    .transform((val) => {
      const match = val.toUpperCase().match(/\b([A-C][1-2])\b/);
      return (match ? match[1] : val.toUpperCase()) as "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
    })
    .pipe(cefrEnum)
    .catch("B1"),
  examples: z.array(contextExampleSchema).min(1),
});

function cleanAndExtractJson(raw: string): unknown {
  let cleaned = raw.trim();

  // Strip markdown code fences if wrapped
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  // Find opening and closing braces to isolate JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
}

async function requestGroq(
  model: string,
  prompt: string,
  apiKey: string,
  timeoutMs: number,
  sourceLanguageName: string
): Promise<string> {
  const response = await axios.post<GroqChatCompletionResponse>(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model,
      messages: [
        {
          role: "system",
          content: `You are a linguistic database assistant for ${sourceLanguageName} learners. Return strictly valid JSON adhering exactly to the requested schema. Never output markdown code fences or conversational text.`,
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: timeoutMs,
    }
  );

  const content = response.data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Groq returned empty response content");
  }
  return content;
}

async function requestGemini(
  model: string,
  prompt: string,
  apiKey: string,
  timeoutMs: number
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const response = await axios.post<GeminiGenerateContentResponse>(
    url,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    },
    {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: timeoutMs,
    }
  );

  const content = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) {
    throw new Error("Gemini returned empty candidate content");
  }
  return content;
}

function resolveApiKeys(optionsOrKey?: string | AIServiceOptions): {
  groqKey: string;
  geminiKey: string;
} {
  let groqKey = env.GROQ_API_KEY;
  let geminiKey = env.GEMINI_API_KEY;

  if (typeof optionsOrKey === "string" && optionsOrKey.trim().length > 0) {
    const trimmed = optionsOrKey.trim();
    if (trimmed.startsWith("gsk_")) {
      groqKey = trimmed;
    } else {
      geminiKey = trimmed;
    }
  } else if (optionsOrKey && typeof optionsOrKey === "object") {
    if (optionsOrKey.customGroqApiKey?.trim()) {
      groqKey = optionsOrKey.customGroqApiKey.trim();
    }
    if (optionsOrKey.customGeminiApiKey?.trim()) {
      geminiKey = optionsOrKey.customGeminiApiKey.trim();
    }
  }

  return { groqKey, geminiKey };
}

function resolveLangOptions(
  optionsOrKey?: string | AIServiceOptions
): EnrichmentLanguageOptions | undefined {
  if (optionsOrKey && typeof optionsOrKey === "object") {
    const trimmedContext = optionsOrKey.contextSentence?.trim();
    return {
      sourceLang: optionsOrKey.sourceLang,
      targetLang: optionsOrKey.targetLang,
      ...(trimmedContext ? { contextSentence: trimmedContext } : {}),
    };
  }
  return undefined;
}

/**
 * Enriches a word or expression using a resilient cascade of AI models.
 */
export async function enrichWordOrExpression(
  text: string,
  type: VocabularyType,
  optionsOrKey?: string | AIServiceOptions
): Promise<AIEnrichmentResult> {
  const trimmedText = text?.trim();
  if (!trimmedText) {
    throw new ValidationError("Text to enrich cannot be empty");
  }

  const langOptions = resolveLangOptions(optionsOrKey);
  const sourceLanguageName = resolveLanguagePromptName(langOptions?.sourceLang, "English");
  const prompt = buildEnrichmentPrompt(trimmedText, type, langOptions);
  const { groqKey, geminiKey } = resolveApiKeys(optionsOrKey);
  const errors: string[] = [];

  for (const candidate of DEFAULT_AI_CASCADE) {
    const apiKey = candidate.provider === "groq" ? groqKey : geminiKey;
    if (!apiKey) {
      continue;
    }

    try {
      let rawContent: string;
      if (candidate.provider === "groq") {
        rawContent = await requestGroq(
          candidate.model,
          prompt,
          apiKey,
          candidate.timeoutMs,
          sourceLanguageName
        );
      } else {
        rawContent = await requestGemini(candidate.model, prompt, apiKey, candidate.timeoutMs);
      }

      const parsedJson = cleanAndExtractJson(rawContent);
      const validated = aiEnrichmentResponseSchema.parse(parsedJson);
      const ranked = selectRankedTranslationsWithDetails(
        validated.translations,
        validated.translation
      );
      if (!ranked.translation) {
        throw new Error("AI response did not include any usable translation");
      }

      return {
        word: validated.word || trimmedText,
        ipa: type === "word" ? validated.ipa : undefined,
        translation: ranked.translation,
        translations: validated.translations,
        translationDetails: ranked.details.length > 0 ? ranked.details : undefined,
        cefr: validated.cefr,
        examples: validated.examples,
        modelUsed: `${candidate.model} (${candidate.provider})`,
      };
    } catch (err) {
      let message = String(err);
      if (axios.isAxiosError(err)) {
        const details = err.response?.data
          ? typeof err.response.data === "object"
            ? JSON.stringify(err.response.data)
            : String(err.response.data)
          : err.message;
        message = `HTTP ${err.response?.status || "ERR"}: ${details}`;
      } else if (err instanceof Error) {
        message = err.message;
      }
      errors.push(`[${candidate.provider}/${candidate.model}]: ${message}`);
      // Fall through to next model candidate in cascade
    }
  }

  throw new ExternalServiceError(
    "AI Cascade",
    `All models failed to enrich "${trimmedText}". Errors:\n${errors.join("\n")}`
  );
}
