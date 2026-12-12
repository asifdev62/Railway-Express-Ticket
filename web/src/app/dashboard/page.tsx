import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  MapPin,
  Route,
  ScrollText,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard | Railway Ticket Express",
  description: "Manage users, catalog, and bookings from the Railway Express console.",
};

const modules = [
  {
    href: "/dashboard/users",
    title: "Users & Roles",
    description: "Promote accounts to operator or admin, or return them to passenger access.",
    icon: Users,
    available: true,
  },
  {
    href: "/dashboard/stations",
    title: "Stations",
    description: "Maintain station codes, cities, and active status.",
    icon: MapPin,
    available: false,
  },
  {
    href: "/dashboard/trains",
    title: "Trains & Coaches",
    description: "Configure trains and their coach layouts.",
    icon: TrainFront,
    available: false,
  },
  {
    href: "/dashboard/routes",
    title: "Routes",
    description: "Build ordered stops with travel offsets.",
    icon: Route,
    available: false,
  },
  {
    href: "/dashboard/schedules",
    title: "Schedules",
    description: "Publish bookable departures and update their status.",
    icon: CalendarClock,
    available: false,
  },
  {
    href: "/dashboard/bookings",
    title: "Bookings",
    description: "Search bookings by reference and review booking status.",
    icon: Ticket,
    available: false,
  },
  {
    href: "/dashboard/audit",
    title: "Audit Logs",
    description: "Review admin actions and status changes.",
    icon: ScrollText,
    available: false,
  },
] as const;

export default function DashboardPage() {
  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-rail-border bg-rail-paper px-6 py-7 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-blue">
          Railway Express
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
          Admin dashboard
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-rail-ink-muted">
          Manage the catalog, user access, and bookings from one place. Modules marked coming soon
          are next on the build list.
        </p>
        <p className="mt-4 inline-flex rounded-full border border-rail-gold/50 bg-rail-gold/10 px-3 py-1 text-xs font-medium text-rail-gold-dark">
          Role protection will be enabled with the dashboard session guard.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {modules.map((module) => {
          const Icon = module.icon;

          return (
            <Link
              key={module.href}
              href={module.href}
              className={cn(
                "group rounded-2xl border border-rail-border bg-rail-paper p-5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream",
                module.available
                  ? "hover:-translate-y-0.5 hover:border-rail-blue/40 hover:shadow-md hover:shadow-rail-ink/5"
                  : "opacity-80 hover:border-rail-gold/60",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-rail-cream text-rail-blue">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                    module.available
                      ? "bg-rail-green/10 text-rail-green-dark"
                      : "bg-rail-gold/15 text-rail-gold-dark",
                  )}
                >
                  {module.available ? "Available" : "Coming soon"}
                </span>
              </div>
              <h2 className="mt-4 flex items-center gap-1.5 text-base font-semibold text-rail-ink">
                {module.title}
                <ArrowRight
                  className="size-4 text-rail-blue opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-rail-ink-muted">{module.description}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
