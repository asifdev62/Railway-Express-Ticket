import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  MapPin,
  Route,
  ScrollText,
  Search,
  Ticket,
  TrainFront,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import { requireSession } from "@/lib/dashboard-access";
import { cn } from "@/lib/utils";
import { userRoleLabels, type UserRole } from "@/types/user";

export const metadata: Metadata = {
  title: "Dashboard | Railway Ticket Express",
  description: "Role-aware dashboard for passengers, operators, and admins.",
};

type DashboardModule = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  roles: readonly UserRole[];
  available: boolean;
};

const modules: DashboardModule[] = [
  {
    href: "/dashboard/users",
    title: "Users & Roles",
    description: "Promote accounts to operator or admin, or return them to passenger access.",
    icon: Users,
    roles: ["admin"],
    available: true,
  },
  {
    href: "/dashboard/stations",
    title: "Stations",
    description: "Maintain station codes, cities, and active status.",
    icon: MapPin,
    roles: ["admin"],
    available: false,
  },
  {
    href: "/dashboard/trains",
    title: "Trains & Coaches",
    description: "Capture train, route, schedule, and seat details for the catalog.",
    icon: TrainFront,
    roles: ["admin", "operator"],
    available: true,
  },
  {
    href: "/dashboard/routes",
    title: "Routes",
    description: "Build ordered stops with travel offsets.",
    icon: Route,
    roles: ["admin"],
    available: false,
  },
  {
    href: "/dashboard/schedules",
    title: "Schedules",
    description: "Review published departures and schedule status.",
    icon: CalendarClock,
    roles: ["admin", "operator"],
    available: false,
  },
  {
    href: "/dashboard/bookings",
    title: "Bookings",
    description: "Search bookings by reference and review booking status.",
    icon: Ticket,
    roles: ["admin", "operator"],
    available: false,
  },
  {
    href: "/dashboard/audit",
    title: "Audit Logs",
    description: "Review admin actions and status changes.",
    icon: ScrollText,
    roles: ["admin"],
    available: false,
  },
  {
    href: "/search",
    title: "Find Trains",
    description: "Search live schedules and start a new journey.",
    icon: Search,
    roles: ["passenger"],
    available: false,
  },
  {
    href: "/bookings",
    title: "My Bookings",
    description: "View your bookings, ticket references, and journey status.",
    icon: Ticket,
    roles: ["passenger"],
    available: false,
  },
  {
    href: "/profile",
    title: "My Profile",
    description: "Keep your account details up to date.",
    icon: UserRound,
    roles: ["passenger"],
    available: false,
  },
];

const roleBadgeClasses: Record<UserRole, string> = {
  passenger: "bg-rail-mist text-rail-green-dark",
  operator: "bg-rail-sand/50 text-rail-gold-dark",
  admin: "bg-rail-blue/10 text-rail-blue",
};

const roleHeadings: Record<UserRole, string> = {
  passenger: "Passenger dashboard",
  operator: "Operator dashboard",
  admin: "Admin dashboard",
};

const roleDescriptions: Record<UserRole, string> = {
  passenger: "Search for trains and keep track of your upcoming journeys.",
  operator:
    "Capture train details and review schedules and bookings. User and role management stays with admins.",
  admin: "Manage the catalog, user access, and bookings from one place.",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await requireSession();
  const { denied } = await searchParams;
  const firstName = user.name.trim().split(/\s+/)[0] ?? "";
  const visibleModules = modules.filter((module) => module.roles.includes(user.role));

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-rail-border bg-rail-paper px-6 py-7 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-blue">
            Railway Express
          </p>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-semibold",
              roleBadgeClasses[user.role],
            )}
          >
            {userRoleLabels[user.role]}
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
          {roleHeadings[user.role]}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-rail-ink-muted">
          {firstName ? `Welcome back, ${firstName}. ` : null}
          {roleDescriptions[user.role]}
        </p>
      </header>

      {denied === "1" ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rail-red/20 bg-rail-red/5 px-4 py-3 text-sm text-rail-red-dark"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>You do not have access to that area. Your role only allows the links shown here.</p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {visibleModules.map((module) => {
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
