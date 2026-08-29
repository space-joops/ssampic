import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { CompareSlider } from "@/components/spot/CompareSlider";
import { PhotoGrid } from "@/components/spot/PhotoGrid";
import { Slideshow } from "@/components/spot/Slideshow";
import type { PhotoView } from "@/components/spot/types";
import { getSpotWithPhotos } from "@/db/queries";
import { formatDate } from "@/lib/format";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const VIEWS = [
  { key: "grid", label: "타임라인" },
  { key: "compare", label: "비교" },
  { key: "play", label: "슬라이드쇼" },
] as const;
type View = (typeof VIEWS)[number]["key"];

export default async function SpotPage(props: PageProps<"/spots/[id]">) {
  const { id } = await props.params;
  const { view: rawView } = await props.searchParams;
  if (!isUuid(id)) notFound();

  const data = await getSpotWithPhotos(id);
  if (!data) notFound();
  const { spot } = data;

  const viewParam = Array.isArray(rawView) ? rawView[0] : rawView;
  const view: View = VIEWS.some((v) => v.key === viewParam) ? (viewParam as View) : "grid";

  const photos: PhotoView[] = data.photos.map((p) => ({
    id: p.id,
    url: p.url,
    width: p.width,
    height: p.height,
    takenAt: p.takenAt.toISOString(),
    createdByName: p.createdByName,
  }));
  const aspect = spot.width / spot.height;
  const first = photos[0];
  const last = photos[photos.length - 1];

  return (
    <>
      <Header backHref="/" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-32">
        <section className="py-4">
          <h1 className="text-2xl font-bold tracking-tight">{spot.name}</h1>
          {spot.description && (
            <p className="mt-1 whitespace-pre-line text-sm text-muted">{spot.description}</p>
          )}
          <p className="mt-2 text-xs text-muted">
            {photos.length}장
            {first && ` · ${formatDate(first.takenAt)}`}
            {photos.length > 1 && last && ` ~ ${formatDate(last.takenAt)}`}
            {` · ${spot.createdByName}`}
          </p>
        </section>

        <nav className="flex gap-2" aria-label="보기 방식">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={`/spots/${id}?view=${v.key}`}
              replace
              scroll={false}
              aria-current={view === v.key ? "page" : undefined}
              className={`flex min-h-10 items-center rounded-full px-4 text-sm font-medium ${view === v.key ? "bg-foreground text-background" : "bg-surface text-muted"}`}
            >
              {v.label}
            </Link>
          ))}
        </nav>

        <div className="mt-4">
          {photos.length === 0 ? (
            <p className="text-sm text-muted">아직 사진이 없어요.</p>
          ) : view === "grid" ? (
            <PhotoGrid photos={photos} aspect={aspect} />
          ) : photos.length < 2 ? (
            <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
              사진이 2장 이상 모이면 {view === "compare" ? "비교" : "슬라이드쇼"}를 볼 수 있어요.
            </div>
          ) : view === "compare" ? (
            <CompareSlider photos={photos} aspect={aspect} />
          ) : (
            <Slideshow photos={photos} aspect={aspect} />
          )}
        </div>
      </main>

      <Link
        href={`/spots/${id}/capture`}
        className="fixed right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-black shadow-lg shadow-black/40 active:scale-95"
        style={{ bottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        📷 이 구도로 찍기
      </Link>
    </>
  );
}
