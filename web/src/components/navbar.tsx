"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Menu, User, X } from "lucide-react";

import { RailwayMark } from "@/components/railway-mark";
import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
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

const menuItemClasses =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rail-ink/80 transition-colors hover:bg-rail-cream hover:text-rail-blue focus-visible:bg-rail-cream focus-visible:text-rail-blue focus-visible:outline-none";

type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

function getInitials(name: string, email: string) {
  const source = name.trim() || email.trim();

  if (!source) {
    return "?";
  }

  const parts = source.split(/\s+/).filter(Boolean);
  const first = parts[0];

  if (!first) {
    return "?";
  }

  if (parts.length === 1) {
    return first.slice(0, 2).toUpperCase();
  }

  const last = parts[parts.length - 1] ?? first;

  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function UserAvatar({ user, className }: { user: SessionUser; className?: string }) {
  const [hasImageError, setHasImageError] = useState(false);
  const showImage = Boolean(user.image) && !hasImageError;

  return (
    <span
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-rail-border bg-rail-blue text-xs font-semibold text-white",
        className,
      )}
    >
      {showImage ? (
        // Avatars are user-provided remote URLs, so plain img avoids remote-domain config.
        <img
          src={user.image ?? ""}
          alt=""
          className="size-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setHasImageError(true)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(user.name, user.email)}</span>
      )}
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const user: SessionUser | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }
    : null;

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => {
    if (!isAccountMenuOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsAccountMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAccountMenuOpen]);

  async function handleSignOut() {
    setIsSigningOut(true);

    const { error } = await authClient.signOut();

    setIsSigningOut(false);

    if (error) {
      return;
    }

    setIsAccountMenuOpen(false);
    setIsMenuOpen(false);
    router.replace("/");
    router.refresh();
  }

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
          {isSessionPending ? (
            <span
              aria-hidden="true"
              className="size-9 animate-pulse rounded-full border border-rail-border bg-rail-paper"
            />
          ) : user ? (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={isAccountMenuOpen}
                aria-controls="account-menu"
                aria-label={`Open account menu for ${user.name || user.email}`}
                className="flex items-center gap-1.5 rounded-full border border-rail-border bg-rail-paper p-1 pr-2 transition-colors hover:border-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
              >
                <UserAvatar key={user.image ?? user.id} user={user} />
                <ChevronDown
                  className={cn(
                    "size-4 text-rail-ink/60 transition-transform duration-200",
                    isAccountMenuOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {isAccountMenuOpen ? (
                <div
                  id="account-menu"
                  role="menu"
                  aria-label="Account"
                  className="absolute right-0 top-full mt-2 w-64 overflow-hidden rounded-xl border border-rail-border bg-rail-paper shadow-lg shadow-rail-ink/10"
                >
                  <div className="border-b border-rail-border px-4 py-3">
                    <p className="truncate text-sm font-semibold text-rail-ink">
                      {user.name || "Passenger"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-rail-ink-muted">{user.email}</p>
                  </div>

                  <div className="p-1.5">
                    <Link
                      href="/profile"
                      role="menuitem"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className={menuItemClasses}
                    >
                      <User className="size-4 text-rail-blue/80" aria-hidden="true" />
                      My Profile
                    </Link>
                    <Link
                      href="/dashboard"
                      role="menuitem"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className={menuItemClasses}
                    >
                      <LayoutDashboard className="size-4 text-rail-blue/80" aria-hidden="true" />
                      Dashboard
                    </Link>
                  </div>

                  <div className="border-t border-rail-border p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      disabled={isSigningOut}
                      className={cn(
                        menuItemClasses,
                        "text-rail-red hover:bg-rail-red/10 hover:text-rail-red-dark disabled:cursor-not-allowed disabled:opacity-60",
                      )}
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      {isSigningOut ? "Signing out..." : "Sign out"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="rounded-md px-3 py-2 text-sm font-medium text-rail-ink/80 transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
              >
                Login
              </Link>
              <Link href="/sign-up" className={primaryButtonClasses}>
                Get Started
              </Link>
            </>
          )}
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
            {user ? (
              <>
                <div className="flex items-center gap-3 rounded-lg px-3 py-2">
                  <UserAvatar key={user.image ?? user.id} user={user} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-rail-ink">
                      {user.name || "Passenger"}
                    </p>
                    <p className="truncate text-xs text-rail-ink-muted">{user.email}</p>
                  </div>
                </div>
                <Link
                  href="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className={menuItemClasses}
                >
                  <User className="size-4 text-rail-blue/80" aria-hidden="true" />
                  My Profile
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setIsMenuOpen(false)}
                  className={menuItemClasses}
                >
                  <LayoutDashboard className="size-4 text-rail-blue/80" aria-hidden="true" />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className={cn(
                    menuItemClasses,
                    "text-rail-red hover:bg-rail-red/10 hover:text-rail-red-dark disabled:cursor-not-allowed disabled:opacity-60",
                  )}
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {isSigningOut ? "Signing out..." : "Sign out"}
                </button>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
