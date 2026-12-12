import type { Metadata } from "next";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Schedules | Railway Ticket Express",
};

export default function SchedulesPage() {
  return (
    <ModulePlaceholder
      title="Schedules"
      description="Publish bookable departures, assign trains and routes, and update schedule status."
    />
  );
}
