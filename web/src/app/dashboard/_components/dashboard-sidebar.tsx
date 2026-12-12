"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  LayoutDashboard,
  MapPin,
  Route,
  ScrollText,
  Search,
  Ticket,
  TrainFront,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/user";

type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: readonly UserRole[];
};

type NavSection = {
  title: string | null;
  links: NavLink[];
};

const sections: NavSection[] = [
  {
    title: null,
    links: [
      {
        href: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        roles: ["admin", "operator", "passenger"],
      },
    ],
  },
  {
    title: "Catalog",
    links: [
      { href: "/dashboard/stations", label: "Stations", icon: MapPin, roles: ["admin"] },
      {
        href: "/dashboard/trains",
        label: "Trains & Coaches",
        icon: TrainFront,
        roles: ["admin", "operator"],
      },
      { href: "/dashboard/routes", label: "Routes", icon: Route, roles: ["admin"] },
    ],
  },
  {
    title: "Operations",
    links: [
      {
        href: "/dashboard/schedules",
        label: "Schedules",
        icon: CalendarClock,
        roles: ["admin", "operator"],
      },
      {
        href: "/dashboard/bookings",
        label: "Bookings",
        icon: Ticket,
        roles: ["admin", "operator"],
      },
      { href: "/dashboard/users", label: "Users & Roles", icon: Users, roles: ["admin"] },
      { href: "/dashboard/audit", label: "Audit Logs", icon: ScrollText, roles: ["admin"] },
    ],
  },
  {
    title: "My travel",
    links: [
      { href: "/search", label: "Find Trains", icon: Search, roles: ["passenger"] },
      { href: "/bookings", label: "My Bookings", icon: Ticket, roles: ["passenger"] },
      { href: "/profile", label: "My Profile", icon: User, roles: ["passenger"] },
    ],
  },
];

export function DashboardSidebar({ role }: { role: UserRole }) {
  const pathname = usePathname();

  const visibleSections = sections
    .map((section) => ({
      ...section,
      links: section.links.filter((link) => link.roles.includes(role)),
    }))
    .filter((section) => section.links.length > 0);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <aside aria-label="Dashboard navigation" className="lg:w-64 lg:shrink-0">
      <div className="rounded-2xl border border-rail-border bg-rail-paper p-2 lg:sticky lg:top-24">
        <div className="flex items-start gap-1 overflow-x-auto lg:flex-col lg:gap-0 lg:overflow-visible">
          {visibleSections.map((section, index) => (
            <div
              key={section.title ?? `section-${index}`}
              className={cn(
                "shrink-0",
                index > 0 && "lg:mt-2 lg:border-t lg:border-rail-border lg:pt-2",
              )}
            >
              {section.title ? (
                <p className="hidden px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-rail-ink-muted lg:block">
                  {section.title}
                </p>
              ) : null}
              <ul className="flex gap-1 lg:flex-col">
                {section.links.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.href);

                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper",
                          active
                            ? "bg-rail-blue text-white"
                            : "text-rail-ink/75 hover:bg-rail-cream hover:text-rail-blue",
                        )}
                      >
                        <Icon
                          className={cn("size-4", active ? "text-white" : "text-rail-blue/80")}
                          aria-hidden="true"
                        />
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
