import { ImageResponse } from "next/og";
import { iconElement } from "@/lib/icon";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/pwa-icon/[size]">,
) {
  const { size: raw } = await ctx.params;
  const size = raw === "512" ? 512 : 192;
  return new ImageResponse(iconElement(size), {
    width: size,
    height: size,
    headers: { "Cache-Control": "public, max-age=86400, immutable" },
  });
}
