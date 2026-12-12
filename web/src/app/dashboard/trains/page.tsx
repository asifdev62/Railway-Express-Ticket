import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { TrainManager } from "./_components/train-manager";

export const metadata: Metadata = {
  title: "Trains & Coaches | Railway Ticket Express",
  description: "Create, edit, and remove trains in the Railway Express catalog.",
};

export default async function TrainsPage() {
  await requireRole(["admin", "operator"]);

  return <TrainManager />;
}
