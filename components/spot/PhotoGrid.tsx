import Image from "next/image";
import { formatDate } from "@/lib/format";
import type { PhotoView } from "./types";

export function PhotoGrid({ photos, aspect }: { photos: PhotoView[]; aspect: number }) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {photos.map((p, i) => (
        <figure key={p.id}>
          <div className="relative w-full overflow-hidden rounded-md bg-surface" style={{ aspectRatio: `${aspect}` }}>
            <Image
              src={p.url}
              alt={`${i + 1}번째 사진 · ${formatDate(p.takenAt)}`}
              fill
              sizes="(max-width: 672px) 33vw, 224px"
              className="object-cover"
            />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-black">
                기준
              </span>
            )}
          </div>
          <figcaption className="mt-1 text-center text-[11px] text-muted">
            {formatDate(p.takenAt)}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
