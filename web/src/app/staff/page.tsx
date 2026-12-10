import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/session";

export default async function StaffPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role ?? "PASSENGER";

  if (role !== "ADMIN" && role !== "STAFF") {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-12">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Staff area</h1>
        <p className="mt-2 text-sm text-slate-400">
          Operational tools for staff arrive with the booking milestone.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
        <p>
          Accessible to <span className="text-slate-100">STAFF</span> and{" "}
          <span className="text-slate-100">ADMIN</span>. The API enforces this independently.
        </p>
      </section>
    </main>
  );
}
