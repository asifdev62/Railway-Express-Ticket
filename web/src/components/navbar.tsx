"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { RailwayMark } from "@/components/railway-mark";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Find Trains" },
  { href: "/bookings", label: "My Bookings" },
] as const;

const primaryButtonClasses = cn(
  buttonVariants({ size: "lg" }),
  "h-9 px-4 font-semibold bg-rail-blue text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-rail-blue-dark focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream active:translate-y-0",
);

export function Navbar() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-rail-border bg-rail-cream">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-6 px-6">
        <Link
          href="/"
          aria-label="Railway Express home"
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
        >
          <span className="flex size-10 items-center justify-center rounded-full border border-rail-border bg-rail-paper transition-transform duration-300 hover:scale-105">
            <RailwayMark className="size-8" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-rail-ink">
            Railway <span className="text-rail-blue">Express</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => {
            const active = isActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md border-b-2 pb-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream",
                  active
                    ? "border-rail-gold text-rail-blue"
                    : "border-transparent text-rail-ink/70 hover:border-rail-gold/50 hover:text-rail-blue",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/sign-in"
            className="rounded-md px-3 py-2 text-sm font-medium text-rail-ink/80 transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
          >
            Login
          </Link>
          <Link href="/sign-up" className={primaryButtonClasses}>
            Get Started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav"
          className="inline-flex size-10 items-center justify-center rounded-lg border border-rail-border text-rail-ink transition-colors hover:border-rail-blue hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream md:hidden"
        >
          {isMenuOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {isMenuOpen ? (
        <div
          id="mobile-nav"
          className="max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-rail-border bg-rail-cream md:hidden"
        >
          <nav aria-label="Mobile" className="mx-auto max-w-6xl px-6 py-3">
            <ul className="space-y-1">
              {navLinks.map((link) => {
                const active = isActive(link.href);

                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setIsMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                        active
                          ? "bg-rail-paper text-rail-blue"
                          : "text-rail-ink/80 hover:bg-rail-paper hover:text-rail-blue",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-rail-border px-6 py-4">
            <Link
              href="/sign-in"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-sm font-medium text-rail-ink/80 transition-colors hover:bg-rail-paper hover:text-rail-blue"
            >
              Login
            </Link>
            <Link
              href="/sign-up"
              onClick={() => setIsMenuOpen(false)}
              className={cn(primaryButtonClasses, "w-full justify-center")}
            >
              Get Started
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
