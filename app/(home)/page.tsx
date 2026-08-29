import Link from "next/link";
import { Header } from "@/components/Header";
import { NearbySpots } from "@/components/NearbySpots";
import { SpotCard } from "@/components/SpotCard";
import { getLatestSpots } from "@/db/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const spots = await getLatestSpots(30);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-32">
        <NearbySpots />
        <section className="py-4">
          <h2 className="text-base font-semibold">최신 스팟</h2>
          {spots.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
              아직 스팟이 없어요.
              <br />
              첫 사진을 찍어 스팟을 만들어 보세요.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {spots.map((s) => (
                <SpotCard key={s.id} spot={s} />
              ))}
            </div>
          )}
        </section>
      </main>
      <Link
        href="/spots/new"
        className="fixed right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-black shadow-lg shadow-black/40 active:scale-95"
        style={{ bottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <span className="text-xl leading-none">+</span> 새 스팟
      </Link>
    </>
  );
}
