import type { Metadata } from "next";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Stations | Railway Ticket Express",
};

export default function StationsPage() {
  return (
    <ModulePlaceholder
      title="Stations"
      description="Create and edit station codes, cities, timezones, and active status. This screen will connect to the admin catalog API."
    />
  );
}
