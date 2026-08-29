export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-20">
      <div className="h-7 w-40 animate-pulse rounded bg-surface" />
      <div className="mt-3 h-4 w-56 animate-pulse rounded bg-surface" />
      <div className="mt-6 grid grid-cols-3 gap-1">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-surface" />
        ))}
      </div>
    </main>
  );
}
