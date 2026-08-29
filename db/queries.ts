import { and, asc, between, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { getDb } from "./index";
import { photos, spots } from "./schema";

const photoCount = sql<number>`(select count(*)::int from ${photos} where ${photos.spotId} = ${spots.id})`;

export type SpotCardData = Awaited<ReturnType<typeof getLatestSpots>>[number] & {
  distanceM?: number;
};

export async function getLatestSpots(limit = 30) {
  return getDb()
    .select({ ...getTableColumns(spots), photoCount })
    .from(spots)
    .orderBy(desc(spots.createdAt))
    .limit(limit);
}

export async function getSpotWithPhotos(id: string) {
  const db = getDb();
  const [spot] = await db.select().from(spots).where(eq(spots.id, id)).limit(1);
  if (!spot) return null;
  const spotPhotos = await db
    .select()
    .from(photos)
    .where(eq(photos.spotId, id))
    .orderBy(asc(photos.takenAt), asc(photos.createdAt));
  return { spot, photos: spotPhotos };
}

export async function getNearbySpots(
  lat: number,
  lng: number,
  radiusKm = 50,
  limit = 20,
) {
  // Bounding-box prefilter (uses the (lat, lng) index), then exact Haversine ordering.
  const dLat = radiusKm / 111.32;
  const dLng =
    radiusKm / (111.32 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  const distanceM = sql<number>`6371000 * 2 * asin(sqrt(least(1.0,
      pow(sin(radians(${spots.lat} - ${lat}::float8) / 2), 2) +
      cos(radians(${lat}::float8)) * cos(radians(${spots.lat})) *
      pow(sin(radians(${spots.lng} - ${lng}::float8) / 2), 2))))`;

  return getDb()
    .select({ ...getTableColumns(spots), photoCount, distanceM })
    .from(spots)
    .where(
      and(
        between(spots.lat, lat - dLat, lat + dLat),
        between(spots.lng, lng - dLng, lng + dLng),
      ),
    )
    .orderBy(distanceM)
    .limit(limit);
}

export async function getSpot(id: string) {
  const [spot] = await getDb()
    .select()
    .from(spots)
    .where(eq(spots.id, id))
    .limit(1);
  return spot ?? null;
}
