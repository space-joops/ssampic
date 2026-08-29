"use client";

import { useEffect, useState } from "react";
import type { CaptureResult } from "@/lib/image";
import type { Reference } from "./OverlayCamera";

export type ReviewState =
  | { kind: "idle" }
  | { kind: "uploading"; progress: number }
  | { kind: "error"; message: string };

type Props = {
  image: CaptureResult;
  reference: Reference | null;
  state: ReviewState;
  confirmLabel: string;
  onRetake: () => void;
  onConfirm: () => void;
};

export function ReviewScreen({
  image,
  reference,
  state,
  confirmLabel,
  onRetake,
  onConfirm,
}: Props) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);

  useEffect(() => {
    // Object URLs must be created/revoked in an effect so StrictMode's
    // mount → unmount → mount cycle never leaves a revoked URL in state.
    const url = URL.createObjectURL(image.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image.blob]);

  const aspect = image.width / image.height;
  const busy = state.kind === "uploading";

  return (
    <div className="flex min-h-dvh flex-col bg-black text-white">
      <div className="flex items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={onRetake} disabled={busy} className="min-h-11 px-3 text-sm disabled:opacity-40">
          다시 찍기
        </button>
        <p className="text-xs text-white/70">
          {image.width}×{image.height}
        </p>
        {reference ? (
          <button
            type="button"
            onClick={() => setCompare((c) => !c)}
            aria-pressed={compare}
            className={`min-h-11 px-3 text-sm ${compare ? "text-accent" : ""}`}
          >
            비교
          </button>
        ) : (
          <div className="w-14" />
        )}
      </div>

      <div className="flex flex-1 items-center justify-center">
        <div
          className="relative overflow-hidden bg-neutral-900"
          style={{
            aspectRatio: `${aspect}`,
            width: `min(100%, calc((100dvh - 13rem) * ${aspect}))`,
          }}
        >
          {previewUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="촬영한 사진" className="absolute inset-0 h-full w-full object-cover" />
          )}
          {reference && compare && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={reference.url}
              alt=""
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
            />
          )}
        </div>
      </div>

      <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
        {state.kind === "error" && (
          <p className="mb-3 text-center text-sm text-red-400">{state.message}</p>
        )}
        {state.kind === "uploading" && (
          <div className="mb-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-accent transition-[width]" style={{ width: `${state.progress}%` }} />
            </div>
            <p className="mt-2 text-center text-xs text-white/60">업로드 중… {Math.round(state.progress)}%</p>
          </div>
        )}
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="flex min-h-14 w-full items-center justify-center rounded-full bg-accent text-base font-semibold text-black disabled:opacity-50"
        >
          {state.kind === "error" ? "다시 시도" : confirmLabel}
        </button>
      </div>
    </div>
  );
}
