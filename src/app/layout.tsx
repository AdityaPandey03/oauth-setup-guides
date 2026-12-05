import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "OAuth Setup Guides",
  description:
    "How long it takes to set up and get approval for an OAuth app, what can block it, and what an agent can do for you. Plus live guides for any app.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
            <Link href="/" className="font-semibold tracking-tight text-[var(--fg)] no-underline">
              OAuth Setup Guides
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/#library" className="text-[var(--muted-strong)] no-underline hover:text-[var(--fg)]">
                Library
              </Link>
              <Link href="/#directory" className="text-[var(--muted-strong)] no-underline hover:text-[var(--fg)]">
                All apps
              </Link>
              <Link href="/method" className="text-[var(--muted-strong)] no-underline hover:text-[var(--fg)]">
                Method
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-24 pt-8">{children}</main>
        <footer className="border-t border-[var(--line)] py-6 text-center text-xs text-[var(--muted)]">
          Built for Composio&apos;s APM (Integrations) take-home. Guides are guidance, not legal advice; check the
          provider&apos;s current docs before you submit for review.
        </footer>
      </body>
    </html>
  );
}
