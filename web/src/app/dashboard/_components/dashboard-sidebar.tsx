"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  LayoutDashboard,
  MapPin,
  Route,
  ScrollText,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

const sections = [
  {
    title: null,
    links: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard }],
  },
  {
    title: "Catalog",
    links: [
      { href: "/dashboard/stations", label: "Stations", icon: MapPin },
      { href: "/dashboard/trains", label: "Trains & Coaches", icon: TrainFront },
      { href: "/dashboard/routes", label: "Routes", icon: Route },
      { href: "/dashboard/schedules", label: "Schedules", icon: CalendarClock },
    ],
  },
  {
    title: "Operations",
    links: [
      { href: "/dashboard/users", label: "Users & Roles", icon: Users },
      { href: "/dashboard/bookings", label: "Bookings", icon: Ticket },
      { href: "/dashboard/audit", label: "Audit Logs", icon: ScrollText },
    ],
  },
] as const;

export function DashboardSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <aside aria-label="Dashboard navigation" className="lg:w-64 lg:shrink-0">
      <div className="rounded-2xl border border-rail-border bg-rail-paper p-2 lg:sticky lg:top-24">
        <div className="flex items-start gap-1 overflow-x-auto lg:flex-col lg:gap-0 lg:overflow-visible">
          {sections.map((section, index) => (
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
