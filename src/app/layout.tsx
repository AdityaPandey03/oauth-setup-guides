import type { Metadata } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { LogoMark } from "@/components/ui/AppIcon";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "OAuth Setup Guides",
  description:
    "How long it takes to set up and get approval for an OAuth app, what can block it, and what an agent can do for you. Plus live guides for any app.",
};

const NAV = [
  ["Library", "/#library"],
  ["Live runs", "/#runs"],
  ["All apps", "/#directory"],
  ["Method", "/method"],
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen">
        <div className="aurora" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <header className="sticky top-0 z-30 px-3 pt-3 sm:px-4">
          <div className="glass-strong mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-2xl pl-3 pr-2 sm:pl-4">
            <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-[var(--fg)] no-underline">
              <LogoMark />
              <span className="hidden sm:inline">OAuth Setup Guides</span>
            </Link>
            <nav className="flex items-center gap-0.5 text-sm font-medium">
              {NAV.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className={`whitespace-nowrap rounded-xl px-2.5 py-2 text-[var(--muted-strong)] no-underline transition hover:bg-[var(--chip)] hover:text-[var(--fg)] sm:px-3 ${
                    label === "Live runs" ? "hidden sm:block" : ""
                  }`}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">{children}</main>
        <footer className="px-4 pb-10">
          <div className="glass mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 rounded-2xl px-5 py-4 text-xs text-[var(--muted)] sm:flex-row">
            <span className="flex items-center gap-2">
              <LogoMark size={20} /> Built for Composio&apos;s APM (Integrations) take-home.
            </span>
            <span className="text-center sm:text-right">
              Guidance, not legal advice. Check the provider&apos;s current docs before you submit for review.
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
