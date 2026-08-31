"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { useUser } from "@/context/UserContext";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { users, activeUser, setActiveUserId, loading } = useUser();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur no-print">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-zinc-900 transition-opacity hover:opacity-80"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white shadow-sm shadow-sky-600/20">
            <FileText className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight sm:text-base">
            Ajaia Docs
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden text-xs font-medium uppercase tracking-wide text-zinc-400 sm:inline">
            Active user
          </span>
          <div
            className="flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 p-1"
            role="group"
            aria-label="Active user switcher"
          >
            {loading && users.length === 0 ? (
              <span className="px-3 py-1 text-xs text-zinc-400">Loading…</span>
            ) : (
              users.map((user) => {
                const selected = activeUser?.id === user.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setActiveUserId(user.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:text-sm",
                      selected
                        ? "bg-sky-600 text-white shadow-sm"
                        : "text-zinc-600 hover:bg-white hover:text-zinc-900",
                    )}
                    aria-pressed={selected}
                  >
                    {user.name}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
