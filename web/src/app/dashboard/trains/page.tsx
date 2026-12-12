import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { TrainForm } from "./_components/train-form";

export const metadata: Metadata = {
  title: "Trains & Coaches | Railway Ticket Express",
  description: "Capture train details for the Railway Express catalog.",
};

export default async function TrainsPage() {
  await requireRole(["admin", "operator"]);

  return <TrainForm />;
}
