import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-[calc(100vh-4.5rem)] flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-sm font-medium tracking-[0.3em] text-sky-400 uppercase">
        Railway Ticket Express
      </p>
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">
        Foundation and accounts are ready.
      </h1>
      <p className="max-w-xl text-base text-slate-400">
        Next.js, Express, Prisma, Better Auth and Tailwind are wired together. Booking features land
        in the next phase.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          className="rounded-full bg-sky-500 px-5 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400"
          href="/register"
        >
          Create account
        </Link>
        <Link
          className="rounded-full border border-slate-700 px-5 py-2 text-sm text-slate-200 transition hover:border-sky-400 hover:text-sky-300"
          href="/login"
        >
          Sign in
        </Link>
        <a
          className="rounded-full border border-slate-700 px-5 py-2 text-sm text-slate-200 transition hover:border-sky-400 hover:text-sky-300"
          href="/health"
        >
          API health
        </a>
      </div>
    </main>
  );
}
