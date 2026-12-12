import type { Metadata } from "next";
import Link from "next/link";

import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Create account | Railway Ticket Express",
  description: "Create your Railway Express account to search trains and book journeys.",
};

export default function SignUpPage() {
  return (
    <div className="mx-auto w-full max-w-md">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rail-blue">Get started</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
        Create your account
      </h1>
      <p className="mt-3 text-sm leading-6 text-rail-ink-muted">
        Search live schedules, book your seat, and keep every ticket in one place.
      </p>

      <SignUpForm />

      <p className="mt-8 border-t border-rail-border pt-6 text-sm text-rail-ink-muted">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-semibold text-rail-blue underline-offset-4 transition-colors hover:text-rail-blue-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
