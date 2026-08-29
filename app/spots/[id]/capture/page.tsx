import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { CaptureFlow } from "@/components/camera/CaptureFlow";
import { getSpot } from "@/db/queries";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function CapturePage(props: PageProps<"/spots/[id]/capture">) {
  await auth.protect();
  const { id } = await props.params;
  if (!isUuid(id)) notFound();
  const spot = await getSpot(id);
  if (!spot) notFound();

  return (
    <CaptureFlow
      spotId={spot.id}
      reference={{ url: spot.referenceUrl, width: spot.width, height: spot.height }}
    />
  );
}
