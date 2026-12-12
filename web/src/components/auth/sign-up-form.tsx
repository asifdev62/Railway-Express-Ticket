"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Info, Loader2, Lock, Mail, UserRound, UserPlus } from "lucide-react";

import { AuthError } from "@/components/auth/auth-error";
import { TextField } from "@/components/auth/text-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type SignUpValues = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: SignUpValues): SignUpErrors {
  const errors: SignUpErrors = {};

  if (!values.name) {
    errors.name = "Enter your full name.";
  } else if (values.name.length < 2) {
    errors.name = "Your name must be at least 2 characters.";
  }

  if (!values.email) {
    errors.email = "Enter your email address.";
  } else if (!emailPattern.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Create a password.";
  } else if (values.password.length < 8) {
    errors.password = "Your password must be at least 8 characters.";
  } else if (values.password.length > 128) {
    errors.password = "Your password must be at most 128 characters.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export function SignUpForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SignUpErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFieldChange(field: keyof SignUpValues) {
    setFieldErrors((current) => {
      if (!(field in current)) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const values: SignUpValues = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };

    const nextErrors = validate(values);
    setFieldErrors(nextErrors);

    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    setIsSubmitting(true);

    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });

    setIsSubmitting(false);

    if (error) {
      setFormError(
        error.status === 422
          ? "An account with this email already exists. Try signing in instead."
          : error.status === 429
            ? "Too many sign-up attempts. Wait a minute and try again."
            : "We couldn't create your account. Please try again.",
      );
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      {formError ? <AuthError message={formError} /> : null}

      <div className="flex items-start gap-2.5 rounded-lg border border-rail-blue/15 bg-rail-blue/5 px-3.5 py-3 text-xs leading-5 text-rail-ink-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-rail-blue" aria-hidden="true" />
        <p>
          New accounts start as <span className="font-semibold text-rail-ink">passengers</span>. An
          administrator can upgrade your access later.
        </p>
      </div>

      <TextField
        id="name"
        name="name"
        type="text"
        label="Full name"
        placeholder="e.g. Ayesha Rahman"
        autoComplete="name"
        icon={UserRound}
        error={fieldErrors.name}
        onChange={() => handleFieldChange("name")}
        required
      />

      <TextField
        id="email"
        name="email"
        type="email"
        label="Email address"
        placeholder="you@example.com"
        autoComplete="email"
        icon={Mail}
        error={fieldErrors.email}
        onChange={() => handleFieldChange("email")}
        required
      />

      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        placeholder="Create a password"
        autoComplete="new-password"
        icon={Lock}
        error={fieldErrors.password}
        hint="Use at least 8 characters."
        onChange={() => handleFieldChange("password")}
        required
      />

      <TextField
        id="confirmPassword"
        name="confirmPassword"
        type="password"
        label="Confirm password"
        placeholder="Re-enter your password"
        autoComplete="new-password"
        icon={Lock}
        error={fieldErrors.confirmPassword}
        onChange={() => handleFieldChange("confirmPassword")}
        required
      />

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-lg bg-rail-blue px-6 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-rail-blue-dark focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper active:translate-y-0 disabled:translate-y-0"
      >
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <UserPlus className="size-4" aria-hidden="true" />
        )}
        {isSubmitting ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
