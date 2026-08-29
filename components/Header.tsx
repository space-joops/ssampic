import Link from "next/link";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";

type Props = { backHref?: string; title?: string };

export function Header({ backHref, title }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
        <div className="flex min-w-0 items-center gap-1">
          {backHref ? (
            <Link
              href={backHref}
              aria-label="뒤로"
              className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M15 5l-7 7 7 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          ) : null}
          <Link href="/" className="truncate text-lg font-bold tracking-tight">
            {title ?? "ssampic"}
          </Link>
        </div>
        <Show when="signed-in">
          <UserButton />
        </Show>
        <Show when="signed-out">
          <SignInButton>
            <button
              type="button"
              className="min-h-11 rounded-full border border-border px-4 text-sm font-medium"
            >
              로그인
            </button>
          </SignInButton>
        </Show>
      </div>
    </header>
  );
}
