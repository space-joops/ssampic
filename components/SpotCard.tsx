import Image from "next/image";
import Link from "next/link";
import { formatDistance } from "@/lib/geo";

export type SpotCardData = {
  id: string;
  name: string;
  referenceUrl: string;
  photoCount: number;
  createdByName: string;
  distanceM?: number;
};

export function SpotCard({ spot }: { spot: SpotCardData }) {
  return (
    <Link
      href={`/spots/${spot.id}`}
      className="block overflow-hidden rounded-2xl bg-surface active:opacity-80"
    >
      <div className="relative aspect-square w-full">
        <Image
          src={spot.referenceUrl}
          alt={spot.name}
          fill
          sizes="(max-width: 640px) 50vw, 320px"
          className="object-cover"
        />
        <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
          {spot.photoCount}장
        </span>
      </div>
      <div className="p-3">
        <p className="truncate font-medium">{spot.name}</p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {spot.distanceM !== undefined
            ? `${formatDistance(spot.distanceM)} · ${spot.createdByName}`
            : spot.createdByName}
        </p>
      </div>
    </Link>
  );
}
