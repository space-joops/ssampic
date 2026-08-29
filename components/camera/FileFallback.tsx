"use client";

import { useRef, useState, type ReactNode } from "react";
import { centerCropResize, decodeImageFile, type CaptureResult } from "@/lib/image";

type Props = {
  aspect: number;
  onCapture: (result: CaptureResult) => void;
  className?: string;
  children: ReactNode;
};

/** Gallery / OS-camera fallback: picks a file, applies EXIF orientation, crops to the spot aspect. */
export function FileFallback({ aspect, onCapture, className, children }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const decoded = await decodeImageFile(file);
      try {
        const image = await centerCropResize(
          decoded.source,
          decoded.width,
          decoded.height,
          aspect,
        );
        onCapture({
          ...image,
          takenAt: new Date(file.lastModified || Date.now()),
        });
      } finally {
        decoded.release();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "사진을 불러오지 못했어요");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={onChange}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={className}
      >
        {busy ? "처리 중…" : children}
      </button>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </>
  );
}
