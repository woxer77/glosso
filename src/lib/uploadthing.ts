import { UTApi } from "uploadthing/server";
import { ExternalServiceError } from "@/lib/errors";

export interface UploadedAudioResult {
  ufsUrl: string;
  key: string;
  size: number;
  mimeType: string;
}

function getUploadThingClient(): UTApi {
  if (!process.env.UPLOADTHING_TOKEN?.trim()) {
    throw new ExternalServiceError(
      "UploadThing",
      "UPLOADTHING_TOKEN environment variable is not configured"
    );
  }
  return new UTApi();
}

export async function uploadAudioToUploadThing(
  file: File
): Promise<UploadedAudioResult> {
  const utapi = getUploadThingClient();
  const result = await utapi.uploadFiles(file);

  if (result.error || !result.data) {
    const message = result.error?.message || "UploadThing returned empty data";
    throw new ExternalServiceError("UploadThing", message, result.error);
  }

  return {
    ufsUrl: result.data.ufsUrl,
    key: result.data.key,
    size: result.data.size,
    mimeType: result.data.type || file.type || "audio/mpeg",
  };
}

export async function deleteAudioFromUploadThing(
  audioKey: string
): Promise<void> {
  if (!audioKey?.trim()) return;
  const utapi = getUploadThingClient();
  await utapi.deleteFiles(audioKey);
}
