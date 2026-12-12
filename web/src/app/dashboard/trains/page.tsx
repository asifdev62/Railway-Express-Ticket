import type { Metadata } from "next";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Trains & Coaches | Railway Ticket Express",
};

export default function TrainsPage() {
  return (
    <ModulePlaceholder
      title="Trains & Coaches"
      description="Register trains and configure their coaches and seat counts. This screen will connect to the admin catalog API."
    />
  );
}
