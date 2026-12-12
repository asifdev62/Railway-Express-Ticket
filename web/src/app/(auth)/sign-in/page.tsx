import type { Metadata } from "next";
import Link from "next/link";

import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in | Railway Ticket Express",
  description: "Sign in to your Railway Express account to manage journeys and bookings.",
};

export default function SignInPage() {
  return (
    <div className="mx-auto w-full max-w-md">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rail-blue">Welcome back</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
        Sign in to your account
      </h1>
      <p className="mt-3 text-sm leading-6 text-rail-ink-muted">
        Pick up where you left off and keep all of your journeys in one place.
      </p>

      <SignInForm />

      <p className="mt-8 border-t border-rail-border pt-6 text-sm text-rail-ink-muted">
        New to Railway Express?{" "}
        <Link
          href="/sign-up"
          className="font-semibold text-rail-blue underline-offset-4 transition-colors hover:text-rail-blue-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
