import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Trains & Coaches | Railway Ticket Express",
};

export default async function TrainsPage() {
  await requireRole(["admin"]);

  return (
    <ModulePlaceholder
      title="Trains & Coaches"
      description="Register trains and configure their coaches and seat counts. This screen will connect to the admin catalog API."
    />
  );
}
