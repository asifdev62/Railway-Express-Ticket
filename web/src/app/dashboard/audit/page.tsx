import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Audit Logs | Railway Ticket Express",
};

export default async function AuditPage() {
  await requireRole(["admin"]);

  return (
    <ModulePlaceholder
      title="Audit Logs"
      description="Review catalog and booking mutations with the actor, action, and timestamp recorded by the API."
    />
  );
}
