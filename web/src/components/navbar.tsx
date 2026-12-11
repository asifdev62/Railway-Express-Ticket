"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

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
            href="/login"
            className="rounded-md px-3 py-2 text-sm font-medium text-rail-ink/80 transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
          >
            Login
          </Link>
          <Link href="/register" className={primaryButtonClasses}>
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
              href="/login"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-sm font-medium text-rail-ink/80 transition-colors hover:bg-rail-paper hover:text-rail-blue"
            >
              Login
            </Link>
            <Link
              href="/register"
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

function RailwayMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <path
        d="M13 2h22a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z"
        className="fill-rail-blue"
      />
      <path d="M15 2h18l3 6H12z" className="fill-rail-blue-dark" />
      <path d="M10 20l14 7 14-7v7l-14 7-14-7z" className="fill-rail-gold" />
      <circle cx="24" cy="22" r="6" className="fill-rail-red" />
      <circle cx="24" cy="22" r="4.5" className="fill-none stroke-white" strokeWidth="1.2" />
      <circle cx="24" cy="22" r="1.4" className="fill-white" />
      <circle cx="14" cy="30" r="1.8" className="fill-rail-gold" />
      <circle cx="34" cy="30" r="1.8" className="fill-rail-gold" />
      <path d="M12 35h24v3H12z" className="fill-rail-red" />
      <circle cx="16" cy="41" r="3.2" className="fill-rail-ink" />
      <circle cx="32" cy="41" r="3.2" className="fill-rail-ink" />
      <path d="M8 46h32" className="stroke-rail-ink" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
