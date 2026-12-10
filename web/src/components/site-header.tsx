"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

export function SiteHeader() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const role = session?.user.role;

  async function handleSignOut() {
    setSigningOut(true);
    await authClient.signOut();
    setSigningOut(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-slate-800 bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link className="text-sm font-semibold tracking-wide text-slate-100" href="/">
          Railway Ticket Express
        </Link>

        <nav className="flex items-center gap-4 text-sm text-slate-300">
          {isPending ? null : session ? (
            <>
              <Link className="hover:text-white" href="/dashboard">
                Dashboard
              </Link>
              {role === "ADMIN" || role === "STAFF" ? (
                <Link className="hover:text-white" href="/staff">
                  Staff
                </Link>
              ) : null}
              {role === "ADMIN" ? (
                <Link className="hover:text-white" href="/admin">
                  Admin
                </Link>
              ) : null}
              <button
                className="rounded-full border border-slate-700 px-3 py-1.5 text-slate-200 transition hover:border-slate-500 disabled:opacity-60"
                disabled={signingOut}
                onClick={handleSignOut}
                type="button"
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link className="hover:text-white" href="/login">
                Sign in
              </Link>
              <Link
                className="rounded-full border border-slate-700 px-3 py-1.5 text-slate-200 transition hover:border-slate-500"
                href="/register"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
