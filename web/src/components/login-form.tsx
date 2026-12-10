"use client";

import { loginSchema } from "@repo/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { authClient } from "@/lib/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    setPending(true);
    const { error: signInError } = await authClient.signIn.email(parsed.data);
    setPending(false);

    if (signInError) {
      setError(signInError.message ?? "Unable to sign in");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={handleSubmit}>
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Email
        <input
          autoComplete="email"
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
          name="email"
          required
          type="email"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Password
        <input
          autoComplete="current-password"
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
          name="password"
          required
          type="password"
        />
      </label>

      {error ? <p className="text-sm text-rose-400">{error}</p> : null}

      <button
        className="rounded-lg bg-sky-500 px-4 py-2 font-medium text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>

      <p className="text-center text-sm text-slate-400">
        No account?{" "}
        <Link className="text-sky-400 hover:text-sky-300" href="/register">
          Register
        </Link>
      </p>
    </form>
  );
}
