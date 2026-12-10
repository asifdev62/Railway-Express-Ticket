import type { Metadata } from "next";

import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  title: "Register | Railway Ticket Express",
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-[calc(100vh-4.5rem)] flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Create an account</h1>
        <p className="mt-2 text-sm text-slate-400">Passenger accounts can book journeys.</p>
      </div>
      <RegisterForm />
    </main>
  );
}
