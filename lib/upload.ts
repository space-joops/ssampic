import { upload } from "@vercel/blob/client";

/** Browser → Vercel Blob directly; the token comes from /api/upload. */
export async function uploadPhoto(
  blob: Blob,
  spotId: string | null,
  onProgress?: (percentage: number) => void,
): Promise<string> {
  const pathname = `spots/${spotId ?? "new"}/${Date.now()}.jpg`;
  const result = await upload(pathname, blob, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: "image/jpeg",
    clientPayload: JSON.stringify({ spotId }),
    onUploadProgress: (e) => onProgress?.(e.percentage),
  });
  return result.url;
}
