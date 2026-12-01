export {
  synthesizeWithGroq,
  synthesizeWithEdgeTts,
  synthesizeSpeechCascade,
  GROQ_TTS_MODEL,
  GROQ_TTS_DEFAULT_VOICE,
  GROQ_TTS_VOICES,
  GROQ_TTS_MAX_TEXT_LENGTH,
  EDGE_TTS_OUTPUT_FORMAT,
} from "./services/tts-service";
export type {
  TtsProvider,
  TtsSynthesisInput,
  TtsSynthesisResult,
} from "./types/tts";
