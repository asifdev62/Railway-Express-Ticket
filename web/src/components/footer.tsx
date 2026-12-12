import Link from "next/link";
import { ArrowUp, Mail } from "lucide-react";

import { RailwayMark } from "@/components/railway-mark";

const footerNav = [
  {
    title: "Explore",
    links: [
      { href: "/", label: "Home" },
      { href: "/search", label: "Find trains" },
      { href: "/bookings", label: "My bookings" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-in", label: "Sign in" },
      { href: "/sign-up", label: "Create account" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="border-t-2 border-rail-gold/70 bg-rail-paper">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_0.8fr_0.8fr_1.1fr] lg:gap-12">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              aria-label="Railway Express home"
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
            >
              <span className="flex size-10 items-center justify-center rounded-full border border-rail-border bg-rail-cream">
                <RailwayMark className="size-8" />
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-rail-ink">
                Railway <span className="text-rail-blue">Express</span>
              </span>
            </Link>

            <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-rail-ink-muted">
              Railway Express Ticket
            </p>
            <p className="mt-2 max-w-sm text-sm leading-6 text-rail-ink-muted">
              Intercity train tickets across Bangladesh — live schedules, secure checkout, and
              instant confirmation.
            </p>
            <span aria-hidden="true" className="mt-5 block h-0.5 w-12 rounded-full bg-rail-gold" />
          </div>

          {footerNav.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-ink-muted">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="rounded-sm text-sm text-rail-ink/75 transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-ink-muted">
              Need a hand?
            </h2>
            <p className="mt-4 text-sm leading-6 text-rail-ink-muted">
              Questions about a booking or your journey? Our support team is here to help.
            </p>
            <a
              href="mailto:support@railwayexpress.com"
              className="mt-4 flex w-fit items-center gap-2 rounded-sm text-sm font-medium text-rail-blue transition-colors hover:text-rail-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
            >
              <Mail className="size-4" aria-hidden="true" />
              support@railwayexpress.com
            </a>
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-rail-green">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-rail-green" />
              Live schedules, every day
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-rail-border pt-6 text-xs text-rail-ink-muted sm:mt-12 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Railway Express. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-rail-red" />
            Built for journeys across Bangladesh.
          </p>
          <a
            href="#main-content"
            className="inline-flex items-center gap-1.5 rounded-sm font-medium text-rail-ink/70 transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
          >
            Back to top
            <ArrowUp className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
