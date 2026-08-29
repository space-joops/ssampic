"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { photos, spots } from "@/db/schema";
import { isBlobUrl } from "@/lib/blob";
import { isValidLat, isValidLng } from "@/lib/geo";
import { isUuid } from "@/lib/validation";

export type PhotoInput = {
  url: string;
  width: number;
  height: number;
  /** ISO string */
  takenAt: string;
};
export type CreateSpotInput = PhotoInput & {
  name: string;
  description?: string;
  lat: number;
  lng: number;
};
export type AddPhotoInput = PhotoInput & { spotId: string };
export type ActionResult =
  | { ok: true; spotId: string }
  | { ok: false; error: string };

class ActionError extends Error {}

async function requireAuthor() {
  const { userId } = await auth();
  if (!userId) throw new ActionError("로그인이 필요해요");
  const user = await currentUser();
  const name =
    user?.fullName ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress.split("@")[0] ||
    "익명";
  return {
    createdBy: userId,
    createdByName: name.slice(0, 100),
    createdByAvatar: user?.imageUrl ?? null,
  };
}

function validatePhoto(input: PhotoInput) {
  if (typeof input.url !== "string" || !isBlobUrl(input.url)) {
    throw new ActionError("잘못된 사진 주소예요");
  }
  const { width, height } = input;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width > 10000 ||
    height > 10000
  ) {
    throw new ActionError("잘못된 이미지 크기예요");
  }
  const takenAt = new Date(input.takenAt);
  if (Number.isNaN(takenAt.getTime())) {
    throw new ActionError("잘못된 촬영 시각이에요");
  }
  return { url: input.url, width, height, takenAt };
}

function toResult(err: unknown): ActionResult {
  if (err instanceof ActionError) return { ok: false, error: err.message };
  console.error(err);
  return { ok: false, error: "저장 중 문제가 생겼어요. 다시 시도해 주세요." };
}

export async function createSpotAction(
  input: CreateSpotInput,
): Promise<ActionResult> {
  try {
    const author = await requireAuthor();
    const name = String(input.name ?? "").trim();
    if (name.length < 1 || name.length > 80) {
      throw new ActionError("이름은 1~80자로 입력해 주세요");
    }
    const description =
      String(input.description ?? "")
        .trim()
        .slice(0, 500) || null;
    if (!isValidLat(input.lat) || !isValidLng(input.lng)) {
      throw new ActionError("위치 정보가 올바르지 않아요");
    }
    const photo = validatePhoto(input);

    const db = getDb();
    const [spot] = await db
      .insert(spots)
      .values({
        name,
        description,
        lat: input.lat,
        lng: input.lng,
        referenceUrl: photo.url,
        width: photo.width,
        height: photo.height,
        ...author,
      })
      .returning({ id: spots.id });
    await db.insert(photos).values({ spotId: spot.id, ...photo, ...author });

    revalidatePath("/");
    revalidatePath(`/spots/${spot.id}`);
    return { ok: true, spotId: spot.id };
  } catch (err) {
    return toResult(err);
  }
}

export async function addPhotoAction(
  input: AddPhotoInput,
): Promise<ActionResult> {
  try {
    const author = await requireAuthor();
    if (typeof input.spotId !== "string" || !isUuid(input.spotId)) {
      throw new ActionError("스팟을 찾을 수 없어요");
    }
    const photo = validatePhoto(input);

    const db = getDb();
    const [spot] = await db
      .select({ id: spots.id, width: spots.width, height: spots.height })
      .from(spots)
      .where(eq(spots.id, input.spotId))
      .limit(1);
    if (!spot) throw new ActionError("스팟을 찾을 수 없어요");

    const spotAspect = spot.width / spot.height;
    const photoAspect = photo.width / photo.height;
    if (Math.abs(spotAspect - photoAspect) / spotAspect > 0.02) {
      throw new ActionError("사진 비율이 스팟과 달라요. 다시 촬영해 주세요.");
    }

    await db.insert(photos).values({ spotId: spot.id, ...photo, ...author });

    revalidatePath("/");
    revalidatePath(`/spots/${spot.id}`);
    return { ok: true, spotId: spot.id };
  } catch (err) {
    return toResult(err);
  }
}
