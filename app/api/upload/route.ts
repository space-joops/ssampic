import { auth } from "@clerk/nextjs/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

const PATHNAME_RE = /^spots\/(new|[0-9a-f-]{36})\/\d+\.jpg$/i;
const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  if (body.type === "blob.generate-client-token") {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "로그인이 필요해요" }, { status: 401 });
    }
  }

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const { userId } = await auth();
        if (!userId) throw new Error("로그인이 필요해요");
        if (!PATHNAME_RE.test(pathname)) throw new Error("잘못된 업로드 경로예요");
        return {
          allowedContentTypes: ["image/jpeg", "image/webp", "image/png"],
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId, clientPayload }),
        };
      },
      // DB rows are written by server actions after the client upload resolves;
      // this webhook cannot reach localhost, so it is intentionally a no-op.
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "업로드 준비에 실패했어요";
    return Response.json({ error: message }, { status: 400 });
  }
}
