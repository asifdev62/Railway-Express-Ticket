import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/session";

export default async function AdminPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role ?? "PASSENGER";

  if (role !== "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-12">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin console</h1>
        <p className="mt-2 text-sm text-slate-400">
          Role management is available from the API. Catalog tools land in the next milestone.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
        <p>
          This page is rendered only for <span className="text-slate-100">ADMIN</span> sessions. The
          API independently enforces the same rule on every admin endpoint.
        </p>
      </section>
    </main>
  );
}
