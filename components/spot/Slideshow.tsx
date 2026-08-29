"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import type { PhotoView } from "./types";

const SPEEDS = [
  { label: "빠르게", ms: 500 },
  { label: "보통", ms: 1000 },
  { label: "천천히", ms: 2000 },
];

export function Slideshow({ photos, aspect }: { photos: PhotoView[]; aspect: number }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1000);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), speed);
    return () => clearInterval(timer);
  }, [playing, speed, photos.length]);

  const current = photos[index];

  return (
    <div className="space-y-4">
      <div className="relative w-full overflow-hidden rounded-xl bg-surface" style={{ aspectRatio: `${aspect}` }}>
        {photos.map((p, i) => (
          <Image
            key={p.id}
            src={p.url}
            alt={formatDate(p.takenAt)}
            fill
            sizes="(max-width: 672px) 100vw, 672px"
            loading="eager"
            className={`object-cover transition-opacity duration-200 ${i === index ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
          {formatDate(current.takenAt)} · {index + 1}/{photos.length}
        </span>
      </div>

      <div className="flex items-center justify-center gap-1.5">
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setIndex(i);
              setPlaying(false);
            }}
            aria-label={`${i + 1}번째 사진`}
            className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-accent" : "w-1.5 bg-white/30"}`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setIndex((i) => (i - 1 + photos.length) % photos.length);
          }}
          className="flex min-h-11 w-16 items-center justify-center rounded-full bg-surface text-sm"
          aria-label="이전"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-accent text-sm font-semibold text-black"
        >
          {playing ? "일시정지" : "재생"}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setIndex((i) => (i + 1) % photos.length);
          }}
          className="flex min-h-11 w-16 items-center justify-center rounded-full bg-surface text-sm"
          aria-label="다음"
        >
          ›
        </button>
      </div>

      <div className="flex justify-center gap-2">
        {SPEEDS.map((s) => (
          <button
            key={s.ms}
            type="button"
            onClick={() => setSpeed(s.ms)}
            aria-pressed={speed === s.ms}
            className={`min-h-9 rounded-full px-3 text-xs ${speed === s.ms ? "bg-white/20 text-white" : "text-muted"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
