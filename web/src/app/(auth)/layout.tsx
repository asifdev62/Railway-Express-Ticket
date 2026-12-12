import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Ticket, TrainFront } from "lucide-react";

import { RailwayMark } from "@/components/railway-mark";

const highlights = [
  {
    icon: TrainFront,
    title: "Live schedules",
    description: "Search real departures and plan your journey with confidence.",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    description: "Pay through a hosted checkout. Your card details stay private.",
  },
  {
    icon: Ticket,
    title: "Instant confirmation",
    description: "Get your ticket and reference the moment your booking is confirmed.",
  },
] as const;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-rail-cream text-rail-ink">
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-rail-blue px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60]"
      >
        Skip to content
      </a>

      <header className="border-b border-rail-border bg-rail-cream">
        <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            aria-label="Railway Express home"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
          >
            <span className="flex size-10 items-center justify-center rounded-full border border-rail-border bg-rail-paper">
              <RailwayMark className="size-8" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-rail-ink">
              Railway <span className="text-rail-blue">Express</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-rail-ink/70 transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-rail-border bg-rail-paper shadow-[0_30px_80px_-56px_rgba(11,27,43,0.55)] lg:grid-cols-[1.05fr_0.95fr]">
          <section className="px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-8">{children}</section>

          <aside className="relative hidden overflow-hidden bg-rail-ink lg:flex lg:flex-col lg:justify-between">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[url('/images/auth-train.png')] bg-cover bg-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-rail-ink/85 via-rail-ink/45 to-rail-ink/95"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-rail-blue/20 mix-blend-multiply"
            />
            <div aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-white/10" />

            <div className="relative flex h-full flex-col justify-start p-8">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-rail-gold" />
                  Railway Express Ticket
                </span>
                <h2 className="mt-6 text-balance text-2xl font-semibold leading-tight tracking-tight text-white">
                  Your next journey starts here.
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-white/75">
                  Book intercity journeys, keep your tickets together, and manage every trip from
                  one place.
                </p>
              </div>

              <ul className="mt-7 space-y-4">
                {highlights.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 backdrop-blur">
                      <Icon className="size-4 text-rail-gold" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{title}</p>
                      <p className="mt-1.5 text-xs leading-5 text-white/70">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mt-7 text-xs text-white/55">
                Built for journeys across Bangladesh.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-rail-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-rail-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Railway Express. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-rail-green" />
            Live schedules, every day
          </p>
        </div>
      </footer>
    </div>
  );
}
