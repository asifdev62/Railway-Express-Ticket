"use client";

import { registerSchema } from "@repo/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { authClient } from "@/lib/auth-client";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    setPending(true);
    const { error: signUpError } = await authClient.signUp.email(parsed.data);
    setPending(false);

    if (signUpError) {
      setError(signUpError.message ?? "Unable to register");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={handleSubmit}>
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Name
        <input
          autoComplete="name"
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
          name="name"
          required
          type="text"
        />
      </label>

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
          autoComplete="new-password"
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
          minLength={8}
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
        {pending ? "Creating account..." : "Create account"}
      </button>

      <p className="text-center text-sm text-slate-400">
        Already registered?{" "}
        <Link className="text-sky-400 hover:text-sky-300" href="/login">
          Sign in
        </Link>
      </p>
    </form>
  );
}
