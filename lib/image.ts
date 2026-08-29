export type CapturedImage = { blob: Blob; width: number; height: number };

/**
 * Center-crop `source` to `targetAspect` (w/h), scale so the long edge is at most
 * `maxEdge`, and encode as JPEG. Used for both camera frames and gallery files so
 * every photo in a spot shares the exact same aspect ratio.
 */
export async function centerCropResize(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetAspect: number,
  maxEdge = 2048,
  quality = 0.85,
): Promise<CapturedImage> {
  let cropW = sourceWidth;
  let cropH = sourceHeight;
  if (sourceWidth / sourceHeight > targetAspect) {
    cropW = Math.round(sourceHeight * targetAspect);
  } else {
    cropH = Math.round(sourceWidth / targetAspect);
  }
  const sx = Math.round((sourceWidth - cropW) / 2);
  const sy = Math.round((sourceHeight - cropH) / 2);
  const scale = Math.min(1, maxEdge / Math.max(cropW, cropH));

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(cropW * scale));
  canvas.height = Math.max(1, Math.round(cropH * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("캔버스를 사용할 수 없어요");
  ctx.drawImage(source, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) throw new Error("이미지 인코딩에 실패했어요");
  return { blob, width: canvas.width, height: canvas.height };
}

export type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

/** Decode a picked file with EXIF orientation applied. */
export async function decodeImageFile(file: File): Promise<DecodedImage> {
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch {
    // Older Safari: <img> applies EXIF orientation by default.
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("이미지를 읽을 수 없어요"));
      img.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  }
}

export type CaptureResult = CapturedImage & { takenAt: Date };
