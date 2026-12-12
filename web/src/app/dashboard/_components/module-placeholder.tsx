import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";

export function ModulePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-2xl border border-dashed border-rail-border bg-rail-paper p-8 sm:p-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-rail-gold/50 bg-rail-gold/10 px-3 py-1 text-xs font-semibold text-rail-gold-dark">
        <Construction className="size-3.5" aria-hidden="true" />
        Coming soon
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">{title}</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-rail-ink-muted">{description}</p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-rail-blue transition-colors hover:text-rail-blue-dark"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to dashboard
      </Link>
    </section>
  );
}
