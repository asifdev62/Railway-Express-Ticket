"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id"> & {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: string;
};

export function TextField({
  id,
  label,
  icon: Icon,
  error,
  hint,
  type = "text",
  ...props
}: TextFieldProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && isRevealed ? "text" : type;
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-rail-ink">
        {label}
      </label>
      <div className="relative">
        <Icon
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70"
          aria-hidden="true"
        />
        <input
          id={id}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-11 w-full rounded-lg border border-rail-border bg-white pl-10 text-sm text-rail-ink shadow-sm transition-colors placeholder:text-rail-ink-muted/60 hover:border-rail-blue/50 focus:border-rail-blue focus:outline-none focus:ring-2 focus:ring-rail-blue/25 [color-scheme:light]",
            isPassword ? "pr-11" : "pr-3",
            error && "border-rail-red hover:border-rail-red focus:border-rail-red focus:ring-rail-red/20",
          )}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setIsRevealed((revealed) => !revealed)}
            aria-label={isRevealed ? "Hide password" : "Show password"}
            aria-pressed={isRevealed}
            className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-rail-ink-muted transition-colors hover:bg-rail-cream hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-1"
          >
            {isRevealed ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-rail-red">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-rail-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
