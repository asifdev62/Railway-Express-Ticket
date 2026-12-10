import Link from "next/link";
import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/session";

export default async function DashboardPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role ?? "PASSENGER";

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-12">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 text-sm text-slate-400">Signed in as {session.user.email}</p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs tracking-wide text-slate-500 uppercase">Name</dt>
            <dd className="mt-1 text-slate-100">{session.user.name}</dd>
          </div>
          <div>
            <dt className="text-xs tracking-wide text-slate-500 uppercase">Role</dt>
            <dd className="mt-1 text-slate-100">{role}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          {role === "ADMIN" ? (
            <Link
              className="rounded-full border border-slate-700 px-4 py-2 text-slate-200 hover:border-sky-500 hover:text-sky-300"
              href="/admin"
            >
              Admin console
            </Link>
          ) : null}
          {role === "ADMIN" || role === "STAFF" ? (
            <Link
              className="rounded-full border border-slate-700 px-4 py-2 text-slate-200 hover:border-sky-500 hover:text-sky-300"
              href="/staff"
            >
              Staff area
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
