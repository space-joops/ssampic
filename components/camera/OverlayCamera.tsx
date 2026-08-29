"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { centerCropResize, type CaptureResult } from "@/lib/image";
import { FileFallback } from "./FileFallback";

export type Reference = { url: string; width: number; height: number };

type Props = {
  /** Reference photo to overlay; null when shooting the first photo of a new spot. */
  reference: Reference | null;
  onCapture: (result: CaptureResult) => void;
  onCancel: () => void;
};

type CamStatus = "starting" | "ready" | "denied" | "unavailable" | "error";

async function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException("Camera API unavailable", "NotFoundError");
  }
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
    audio: false,
  });
}

const GRID_STYLE = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)",
  backgroundSize: "33.34% 33.34%",
};

export function OverlayCamera({ reference, onCapture, onCancel }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeRef = useRef(false);
  const [status, setStatus] = useState<CamStatus>("starting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(0.5);
  const [showGrid, setShowGrid] = useState(false);
  const [peek, setPeek] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [streamAspect, setStreamAspect] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  // A spot locks its aspect to the reference photo; a new spot follows device orientation.
  const aspect = reference
    ? reference.width / reference.height
    : streamAspect && streamAspect > 1
      ? 4 / 3
      : 3 / 4;

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const attachStream = useCallback(
    (stream: MediaStream) => {
      if (!activeRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      stopStream();
      streamRef.current = stream;
      setMirrored(
        stream.getVideoTracks()[0]?.getSettings().facingMode === "user",
      );
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.play().catch(() => {
          // autoplay attribute will take over
        });
      }
      setStatus("ready");
    },
    [stopStream],
  );

  const failStream = useCallback((err: unknown) => {
    const name = err instanceof DOMException ? err.name : "";
    if (name === "NotAllowedError" || name === "SecurityError") {
      setStatus("denied");
    } else if (
      name === "NotFoundError" ||
      name === "OverconstrainedError" ||
      name === "NotReadableError"
    ) {
      setStatus("unavailable");
    } else {
      setErrorMessage(err instanceof Error ? err.message : "카메라를 열 수 없어요");
      setStatus("error");
    }
  }, []);

  // State changes only happen inside the promise callbacks, never synchronously,
  // so this is safe to call from the mount effect.
  const startStream = useCallback(() => {
    openCamera().then(attachStream, failStream);
  }, [attachStream, failStream]);

  const retry = useCallback(() => {
    setStatus("starting");
    setErrorMessage(null);
    startStream();
  }, [startStream]);

  useEffect(() => {
    activeRef.current = true;
    startStream();
    const onVisibility = () => {
      if (document.hidden) stopStream();
      else if (!streamRef.current) startStream();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", stopStream);
    return () => {
      activeRef.current = false;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", stopStream);
      stopStream();
    };
  }, [startStream, stopStream]);

  const capture = useCallback(async () => {
    const video = videoRef.current;
    if (!video || status !== "ready" || busy || !video.videoWidth) return;
    setBusy(true);
    try {
      const image = await centerCropResize(
        video,
        video.videoWidth,
        video.videoHeight,
        aspect,
      );
      onCapture({ ...image, takenAt: new Date() });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "촬영에 실패했어요");
    } finally {
      setBusy(false);
    }
  }, [aspect, busy, onCapture, status]);

  const fallbackButton =
    "flex min-h-11 items-center justify-center rounded-full bg-white/10 px-4 text-sm font-medium";

  return (
    <div className="flex min-h-dvh flex-col bg-black text-white">
      <div className="flex items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={onCancel} className="min-h-11 px-3 text-sm">
          닫기
        </button>
        <p className="truncate text-xs text-white/70">
          {reference ? "기준사진을 겹쳐 구도를 맞춰 주세요" : "기준이 될 첫 사진을 찍어 주세요"}
        </p>
        <div className="w-14" />
      </div>

      <div className="flex flex-1 items-center justify-center">
        <div
          className="relative overflow-hidden bg-neutral-900"
          style={{
            aspectRatio: `${aspect}`,
            width: `min(100%, calc((100dvh - 13rem) * ${aspect}))`,
          }}
          onPointerDown={() => setPeek(true)}
          onPointerUp={() => setPeek(false)}
          onPointerLeave={() => setPeek(false)}
          onPointerCancel={() => setPeek(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth && v.videoHeight) {
                setStreamAspect(v.videoWidth / v.videoHeight);
              }
            }}
            className={`absolute inset-0 h-full w-full object-cover ${mirrored ? "-scale-x-100" : ""}`}
          />
          {reference && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={reference.url}
              alt=""
              aria-hidden
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-150"
              style={{ opacity: peek ? 0 : opacity }}
            />
          )}
          {showGrid && (
            <div className="pointer-events-none absolute inset-0" style={GRID_STYLE} />
          )}

          {status !== "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center">
              {status === "starting" && (
                <p className="text-sm text-white/70">카메라 준비 중…</p>
              )}
              {status === "denied" && (
                <>
                  <p className="font-medium">카메라 권한이 필요해요</p>
                  <p className="text-xs text-white/60">
                    브라우저 설정에서 카메라를 허용한 뒤 다시 시도해 주세요.
                  </p>
                </>
              )}
              {status === "unavailable" && (
                <>
                  <p className="font-medium">카메라를 사용할 수 없어요</p>
                  <p className="text-xs text-white/60">
                    HTTPS가 아니거나 카메라가 없는 기기예요. 사진을 직접 선택해 주세요.
                  </p>
                </>
              )}
              {status === "error" && (
                <>
                  <p className="font-medium">문제가 생겼어요</p>
                  <p className="text-xs text-white/60">{errorMessage}</p>
                </>
              )}
              {status !== "starting" && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <button type="button" onClick={retry} className={fallbackButton}>
                    다시 시도
                  </button>
                  <FileFallback aspect={aspect} onCapture={onCapture} className={fallbackButton}>
                    사진 선택
                  </FileFallback>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
        {errorMessage && status === "ready" && (
          <p className="mb-2 text-center text-xs text-red-400">{errorMessage}</p>
        )}
        {reference && (
          <label className="mb-3 flex items-center gap-3 text-xs text-white/70">
            <span className="w-16 shrink-0">겹침 {Math.round(opacity * 100)}%</span>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="h-11 flex-1"
              aria-label="기준사진 불투명도"
            />
          </label>
        )}
        <div className="flex items-center justify-between">
          <FileFallback aspect={aspect} onCapture={onCapture} className={`${fallbackButton} w-20`}>
            갤러리
          </FileFallback>
          <button
            type="button"
            onClick={() => void capture()}
            disabled={status !== "ready" || busy}
            aria-label="촬영"
            className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white/80 disabled:opacity-40"
          >
            <span className={`h-16 w-16 rounded-full ${busy ? "bg-white/60" : "bg-white"}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-pressed={showGrid}
            className={`flex min-h-11 w-20 items-center justify-center rounded-full px-4 text-sm font-medium ${showGrid ? "bg-accent text-black" : "bg-white/10"}`}
          >
            격자
          </button>
        </div>
        {reference && (
          <p className="mt-3 text-center text-xs text-white/50">
            화면을 길게 누르면 기준사진이 잠시 사라져요
          </p>
        )}
      </div>
    </div>
  );
}
