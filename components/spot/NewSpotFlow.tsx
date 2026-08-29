"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createSpotAction } from "@/app/actions/spots";
import { OverlayCamera } from "@/components/camera/OverlayCamera";
import { ReviewScreen, type ReviewState } from "@/components/camera/ReviewScreen";
import type { CaptureResult } from "@/lib/image";
import { uploadPhoto } from "@/lib/upload";
import { useCurrentPosition } from "./useCurrentPosition";

type Step =
  | { kind: "camera" }
  | { kind: "review"; image: CaptureResult }
  | { kind: "form"; image: CaptureResult };

export function NewSpotFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "camera" });
  // Ask for location early so it is ready by the time the form shows.
  const { position, relocate } = useCurrentPosition();

  if (step.kind === "camera") {
    return (
      <OverlayCamera
        reference={null}
        onCapture={(image) => setStep({ kind: "review", image })}
        onCancel={() => router.push("/")}
      />
    );
  }

  if (step.kind === "review") {
    return (
      <ReviewScreen
        image={step.image}
        reference={null}
        state={{ kind: "idle" }}
        confirmLabel="이 사진으로 스팟 만들기"
        onRetake={() => setStep({ kind: "camera" })}
        onConfirm={() => setStep({ kind: "form", image: step.image })}
      />
    );
  }

  return (
    <SpotForm
      image={step.image}
      position={position}
      onRelocate={relocate}
      onBack={() => setStep({ kind: "review", image: step.image })}
    />
  );
}

type FormProps = {
  image: CaptureResult;
  position: ReturnType<typeof useCurrentPosition>["position"];
  onRelocate: () => void;
  onBack: () => void;
};

function SpotForm({ image, position, onRelocate, onBack }: FormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [state, setState] = useState<ReviewState>({ kind: "idle" });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    // Object URLs must be created/revoked in an effect so StrictMode's
    // mount → unmount → mount cycle never leaves a revoked URL in state.
    const url = URL.createObjectURL(image.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image.blob]);

  const canSubmit =
    name.trim().length > 0 && position.status === "ok" && state.kind !== "uploading";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || position.status !== "ok") return;
    setState({ kind: "uploading", progress: 0 });
    try {
      const url = await uploadPhoto(image.blob, null, (p) =>
        setState({ kind: "uploading", progress: p }),
      );
      const result = await createSpotAction({
        name: name.trim(),
        description: description.trim() || undefined,
        lat: position.lat,
        lng: position.lng,
        url,
        width: image.width,
        height: image.height,
        takenAt: image.takenAt.toISOString(),
      });
      if (!result.ok) throw new Error(result.error);
      router.replace(`/spots/${result.spotId}`);
    } catch (err) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : "저장에 실패했어요",
      });
    }
  }

  const busy = state.kind === "uploading";

  return (
    <form onSubmit={onSubmit} className="flex min-h-dvh flex-col">
      <div className="flex items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={onBack} disabled={busy} className="min-h-11 px-3 text-sm disabled:opacity-40">
          뒤로
        </button>
        <p className="text-sm font-medium">새 스팟</p>
        <div className="w-14" />
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-2">
        <div className="flex items-center gap-4">
          <div
            className="relative w-24 shrink-0 overflow-hidden rounded-xl bg-surface"
            style={{ aspectRatio: `${image.width}/${image.height}` }}
          >
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="기준 사진" className="absolute inset-0 h-full w-full object-cover" />
            )}
          </div>
          <p className="text-sm text-muted">
            이 사진이 스팟의 기준 구도가 돼요. 이후 사진은 모두 같은 비율로 저장돼요.
          </p>
        </div>

        <label className="block">
          <span className="text-sm font-medium">이름</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
            autoFocus
            placeholder="예: 한강 잠수교 북단"
            className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-surface px-4 text-base outline-none focus:border-accent"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium">설명 (선택)</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="어디에 서서 어느 방향을 보고 찍는지 적어 두면 좋아요"
            className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base outline-none focus:border-accent"
          />
        </label>

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3">
          <div className="text-sm">
            <p className="font-medium">위치</p>
            <p className="text-xs text-muted">
              {position.status === "locating" && "현재 위치 확인 중…"}
              {position.status === "ok" &&
                `확인됨 · 오차 ±${Math.round(position.accuracy)}m`}
              {position.status === "error" && position.message}
            </p>
          </div>
          {position.status !== "locating" && (
            <button type="button" onClick={onRelocate} className="min-h-11 px-2 text-sm text-accent">
              다시 확인
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
        {state.kind === "error" && (
          <p className="mb-3 text-center text-sm text-red-400">{state.message}</p>
        )}
        {state.kind === "uploading" && (
          <div className="mb-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-accent transition-[width]" style={{ width: `${state.progress}%` }} />
            </div>
            <p className="mt-2 text-center text-xs text-muted">업로드 중… {Math.round(state.progress)}%</p>
          </div>
        )}
        <button
          type="submit"
          disabled={!canSubmit}
          className="flex min-h-14 w-full items-center justify-center rounded-full bg-accent text-base font-semibold text-black disabled:opacity-50"
        >
          {state.kind === "error" ? "다시 시도" : "스팟 만들기"}
        </button>
      </div>
    </form>
  );
}
