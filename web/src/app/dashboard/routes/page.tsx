import type { Metadata } from "next";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Routes | Railway Ticket Express",
};

export default function RoutesPage() {
  return (
    <ModulePlaceholder
      title="Routes"
      description="Build routes from ordered stops with travel offsets so journey search can price and schedule segments."
    />
  );
}
