"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addPhotoAction } from "@/app/actions/spots";
import type { CaptureResult } from "@/lib/image";
import { uploadPhoto } from "@/lib/upload";
import { OverlayCamera, type Reference } from "./OverlayCamera";
import { ReviewScreen, type ReviewState } from "./ReviewScreen";

type Step =
  | { kind: "camera" }
  | { kind: "review"; image: CaptureResult; state: ReviewState };

export function CaptureFlow({ spotId, reference }: { spotId: string; reference: Reference }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "camera" });

  async function submit(image: CaptureResult) {
    const setState = (state: ReviewState) => setStep({ kind: "review", image, state });
    setState({ kind: "uploading", progress: 0 });
    try {
      const url = await uploadPhoto(image.blob, spotId, (p) =>
        setState({ kind: "uploading", progress: p }),
      );
      const result = await addPhotoAction({
        spotId,
        url,
        width: image.width,
        height: image.height,
        takenAt: image.takenAt.toISOString(),
      });
      if (!result.ok) throw new Error(result.error);
      router.replace(`/spots/${spotId}`);
    } catch (err) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : "업로드에 실패했어요",
      });
    }
  }

  if (step.kind === "camera") {
    return (
      <OverlayCamera
        reference={reference}
        onCapture={(image) => setStep({ kind: "review", image, state: { kind: "idle" } })}
        onCancel={() => router.push(`/spots/${spotId}`)}
      />
    );
  }

  return (
    <ReviewScreen
      image={step.image}
      reference={reference}
      state={step.state}
      confirmLabel="이 스팟에 추가"
      onRetake={() => setStep({ kind: "camera" })}
      onConfirm={() => void submit(step.image)}
    />
  );
}
