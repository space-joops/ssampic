import { getNearbySpots } from "@/db/queries";
import { isValidLat, isValidLng } from "@/lib/geo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const rawLimit = Number(searchParams.get("limit") ?? 20);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(50, Math.max(1, Math.floor(rawLimit)))
    : 20;

  if (!isValidLat(lat) || !isValidLng(lng)) {
    return Response.json({ error: "invalid coordinates" }, { status: 400 });
  }

  const spots = await getNearbySpots(lat, lng, 50, limit);
  return Response.json({ spots });
}
