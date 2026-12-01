export type TtsProvider = "groq" | "edge";

export interface TtsSynthesisInput {
  text: string;
  lang?: string;
  voice?: string;
}

export interface TtsSynthesisResult {
  audioBuffer: Buffer;
  contentType: "audio/wav" | "audio/mpeg";
  provider: TtsProvider;
}
