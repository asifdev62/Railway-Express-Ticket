"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Search, ShieldCheck, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  userRoleLabels,
  userRoles,
  type AdminUser,
  type UserListResponse,
  type UserRole,
} from "@/types/user";

const PAGE_SIZE = 10;

const roleBadgeClasses: Record<UserRole, string> = {
  passenger: "bg-rail-mist text-rail-green-dark",
  operator: "bg-rail-sand/50 text-rail-gold-dark",
  admin: "bg-rail-blue/10 text-rail-blue",
};

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: { message?: string } };

    return payload.error?.message ?? fallback;
  } catch {
    return fallback;
  }
}

function getInitials(name: string, email: string) {
  const source = name.trim() || email.trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const first = parts[0];

  if (!first) {
    return "?";
  }

  if (parts.length === 1) {
    return first.slice(0, 2).toUpperCase();
  }

  const last = parts[parts.length - 1] ?? first;

  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function formatDate(value: string | null) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(date);
}

export function RoleManager() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        if (appliedQuery) {
          params.set("query", appliedQuery);
        }

        const response = await fetch(`/api/v1/admin/users?${params.toString()}`, {
          cache: "no-store",
        });

        if (!response.ok) {
          const message = await readErrorMessage(response, "Could not load users.");

          if (!cancelled) {
            setError(message);
          }
          return;
        }

        const payload = (await response.json()) as UserListResponse;

        if (!cancelled) {
          setUsers(payload.data);
          setTotalPages(payload.pagination.totalPages);
          setTotal(payload.pagination.total);
        }
      } catch {
        if (!cancelled) {
          setError("Could not reach the API. Make sure it is running and try again.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [page, appliedQuery]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(query.trim());
  }

  async function handleRoleChange(user: AdminUser, nextRole: UserRole) {
    if (user.role === nextRole || pendingUserId) {
      return;
    }

    setPendingUserId(user.id);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/v1/admin/users/${user.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });

      if (!response.ok) {
        setError(await readErrorMessage(response, "Could not update this user's role."));
        return;
      }

      const payload = (await response.json()) as { data: AdminUser };

      setUsers((current) =>
        current.map((item) => (item.id === payload.data.id ? payload.data : item)),
      );
      setMessage(
        `${payload.data.name}'s role was changed to ${userRoleLabels[payload.data.role]}.`,
      );
    } catch {
      setError("Could not update the role. Make sure the API is running and try again.");
    } finally {
      setPendingUserId(null);
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-rail-blue">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Admin
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
          Users & Roles
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-rail-ink-muted">
          Promote or demote accounts between passenger, operator, and admin access. The dashboard is
          not role-restricted yet, so any signed-in account can use this page for now.
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-rail-border bg-rail-paper">
        <div className="flex flex-col gap-3 border-b border-rail-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-rail-ink">
            <Users className="size-4 text-rail-blue" aria-hidden="true" />
            {total} {total === 1 ? "account" : "accounts"}
          </div>

          <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md" role="search">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name or email"
                aria-label="Search users by name or email"
                className="h-9 w-full rounded-lg border border-rail-border bg-white pl-9 pr-3 text-sm text-rail-ink transition-colors placeholder:text-rail-ink-muted/60 focus:border-rail-blue focus:outline-none focus:ring-2 focus:ring-rail-blue/25"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-rail-blue px-4 text-sm font-semibold text-white transition-colors hover:bg-rail-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
            >
              Search
            </button>
          </form>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 border-b border-rail-red/20 bg-rail-red/5 px-4 py-3 text-sm text-rail-red-dark"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        {message ? (
          <div
            role="status"
            className="flex items-start gap-2.5 border-b border-rail-green/20 bg-rail-green/5 px-4 py-3 text-sm text-rail-green-dark"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{message}</p>
          </div>
        ) : null}

        <div className="relative">
          {isLoading ? (
            <div className="absolute inset-0 z-10 flex items-start justify-center bg-rail-paper/70 pt-16 backdrop-blur-[1px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-rail-border bg-rail-paper px-3 py-1.5 text-xs font-medium text-rail-ink-muted shadow-sm">
                <Loader2 className="size-3.5 animate-spin text-rail-blue" aria-hidden="true" />
                Loading users...
              </span>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-rail-cream/60 text-xs uppercase tracking-[0.12em] text-rail-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    User
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Joined
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Change role
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rail-border">
                {users.map((user) => {
                  const isSaving = pendingUserId === user.id;

                  return (
                    <tr key={user.id} className={cn(isSaving && "bg-rail-cream/50")}>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rail-mist text-xs font-semibold text-rail-green-dark">
                            {getInitials(user.name, user.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-rail-ink">{user.name}</p>
                            <p className="truncate text-xs text-rail-ink-muted">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                            roleBadgeClasses[user.role],
                          )}
                        >
                          {userRoleLabels[user.role]}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={cn(
                            "text-xs font-medium",
                            user.emailVerified ? "text-rail-green" : "text-rail-ink-muted",
                          )}
                        >
                          {user.emailVerified ? "Verified" : "Unverified"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-rail-ink-muted">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <label className="sr-only" htmlFor={`role-${user.id}`}>
                            Role for {user.name}
                          </label>
                          <select
                            id={`role-${user.id}`}
                            value={user.role}
                            disabled={isSaving}
                            onChange={(event) =>
                              void handleRoleChange(user, event.target.value as UserRole)
                            }
                            className="h-9 rounded-lg border border-rail-border bg-rail-paper pl-3 pr-8 text-sm font-medium text-rail-ink transition-colors hover:border-rail-blue/50 focus:border-rail-blue focus:outline-none focus:ring-2 focus:ring-rail-blue/25 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {userRoles.map((role) => (
                              <option key={role} value={role}>
                                {userRoleLabels[role]}
                              </option>
                            ))}
                          </select>
                          {isSaving ? (
                            <Loader2
                              className="size-4 animate-spin text-rail-blue"
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!isLoading && users.length === 0 ? (
            <div className="px-4 py-16 text-center">
              <Users className="mx-auto size-8 text-rail-ink-muted/50" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-rail-ink">No users found</p>
              <p className="mt-1 text-xs text-rail-ink-muted">
                Try a different name or email address.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 border-t border-rail-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-rail-ink-muted">
            {total === 0
              ? "No accounts to show"
              : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total}`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => Math.max(current - 1, 1))}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-rail-border px-3 text-xs font-semibold text-rail-ink transition-colors hover:border-rail-blue hover:text-rail-blue disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-xs font-medium text-rail-ink-muted">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-rail-border px-3 text-xs font-semibold text-rail-ink transition-colors hover:border-rail-blue hover:text-rail-blue disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
