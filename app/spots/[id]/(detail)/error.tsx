"use client";

export default function SpotError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-medium">스팟을 불러오지 못했어요</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 rounded-full bg-surface px-5 text-sm font-medium"
      >
        다시 시도
      </button>
    </main>
  );
}
