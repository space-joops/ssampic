"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import type { PhotoView } from "./types";

type Props = { photos: PhotoView[]; aspect: number };

export function CompareSlider({ photos, aspect }: Props) {
  const [leftId, setLeftId] = useState(photos[0].id);
  const [rightId, setRightId] = useState(photos[photos.length - 1].id);
  const [pos, setPos] = useState(50);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const left = photos.find((p) => p.id === leftId) ?? photos[0];
  const right = photos.find((p) => p.id === rightId) ?? photos[photos.length - 1];

  function updateFromClientX(clientX: number) {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, pct)));
  }

  return (
    <div className="space-y-4">
      <div
        ref={frameRef}
        className="relative w-full touch-none select-none overflow-hidden rounded-xl bg-surface"
        style={{ aspectRatio: `${aspect}` }}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && updateFromClientX(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <Image src={left.url} alt={`이전 · ${formatDate(left.takenAt)}`} fill sizes="(max-width: 672px) 100vw, 672px" className="object-cover" draggable={false} />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
          <Image src={right.url} alt={`이후 · ${formatDate(right.takenAt)}`} fill sizes="(max-width: 672px) 100vw, 672px" className="object-cover" draggable={false} />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.6)]" style={{ left: `calc(${pos}% - 1px)` }} />
        <div
          className="pointer-events-none absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg"
          style={{ left: `${pos}%` }}
          aria-hidden
        >
          ⇔
        </div>
        <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
          {formatDate(left.takenAt)}
        </span>
        <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
          {formatDate(right.takenAt)}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="비교 위치"
          className="sr-only"
        />
      </div>

      <ThumbStrip label="이전" photos={photos} selectedId={left.id} onSelect={setLeftId} />
      <ThumbStrip label="이후" photos={photos} selectedId={right.id} onSelect={setRightId} />
    </div>
  );
}

function ThumbStrip({
  label,
  photos,
  selectedId,
  onSelect,
}: {
  label: string;
  photos: PhotoView[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted">{label}</p>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {photos.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p.id)}
            aria-pressed={p.id === selectedId}
            className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg ${p.id === selectedId ? "ring-2 ring-accent" : "opacity-70"}`}
          >
            <Image src={p.url} alt={formatDate(p.takenAt)} fill sizes="64px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
