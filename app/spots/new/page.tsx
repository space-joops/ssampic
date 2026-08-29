import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { NewSpotFlow } from "@/components/spot/NewSpotFlow";

export const metadata: Metadata = { title: "새 스팟" };

export default async function NewSpotPage() {
  await auth.protect();
  return <NewSpotFlow />;
}
