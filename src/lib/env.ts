import { z } from "zod";

// Auto-load .env in Node runtime (e.g. standalone tsx scripts, CLI tests) if not already loaded
if (typeof window === "undefined" && typeof process !== "undefined") {
  try {
    if (typeof (process as any).loadEnvFile === "function") {
      (process as any).loadEnvFile();
    }
  } catch {
    // Ignore if .env is missing or already loaded
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z
    .string({ required_error: "DATABASE_URL is required" })
    .min(1, "DATABASE_URL is required"),
  JWT_SECRET: z
    .string({ required_error: "JWT_SECRET is required" })
    .min(32, "JWT_SECRET must be at least 32 characters long"),
  ENCRYPTION_KEY: z
    .string({ required_error: "ENCRYPTION_KEY is required" })
    .min(32, "ENCRYPTION_KEY must be at least 32 characters long"),
  YOUTUBE_API_KEY: z
    .string({ required_error: "YOUTUBE_API_KEY is required" })
    .min(1, "YOUTUBE_API_KEY is required"),
  DEEPL_API_KEY: z
    .string({ required_error: "DEEPL_API_KEY is required" })
    .min(1, "DEEPL_API_KEY is required"),
  MYMEMORY_EMAIL: z.string().email().optional().or(z.literal("")),
  GROQ_API_KEY: z
    .string({ required_error: "GROQ_API_KEY is required" })
    .min(1, "GROQ_API_KEY is required"),
  GEMINI_API_KEY: z
    .string({ required_error: "GEMINI_API_KEY is required" })
    .min(1, "GEMINI_API_KEY is required"),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: NodeJS.ProcessEnv = process.env): Env {
  // In client runtime (browser), Next.js strips private server environment variables
  if (typeof window !== "undefined") {
    return rawEnv as unknown as Env;
  }

  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    const formattedErrors = result.error.errors
      .map((err) => `  - ${err.path.join(".")}: ${err.message}`)
      .join("\n");
    throw new Error(`Environment validation failed:\n${formattedErrors}`);
  }

  return result.data;
}

let cachedEnv: Env | null = null;

export const env: Env = new Proxy({} as Env, {
  get(_target, prop: string | symbol) {
    if (!cachedEnv) {
      cachedEnv = validateEnv();
    }
    return (cachedEnv as any)[prop];
  },
  has(_target, prop: string | symbol) {
    if (!cachedEnv) {
      cachedEnv = validateEnv();
    }
    return prop in cachedEnv;
  },
  ownKeys() {
    if (!cachedEnv) {
      cachedEnv = validateEnv();
    }
    return Reflect.ownKeys(cachedEnv);
  },
  getOwnPropertyDescriptor(_target, prop: string | symbol) {
    if (!cachedEnv) {
      cachedEnv = validateEnv();
    }
    return Reflect.getOwnPropertyDescriptor(cachedEnv, prop);
  },
});
