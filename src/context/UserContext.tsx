"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { UserSummary } from "@/lib/types";

type UserContextValue = {
  users: UserSummary[];
  activeUser: UserSummary | null;
  setActiveUserId: (id: string) => void;
  loading: boolean;
  error: string | null;
  refreshUsers: () => Promise<void>;
};

const STORAGE_KEY = "ajaia-active-user-id";

const UserContext = createContext<UserContextValue | null>(null);

function pickActiveUserId(
  data: UserSummary[],
  preferred: string | null,
): string | null {
  if (preferred && data.some((u) => u.id === preferred)) {
    return preferred;
  }
  const alice = data.find((u) => u.email === "alice@example.com");
  return alice?.id ?? data[0]?.id ?? null;
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [activeUserId, setActiveUserIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/users");
      if (!res.ok) {
        throw new Error("Failed to load users");
      }
      const data = (await res.json()) as UserSummary[];
      const stored =
        typeof window !== "undefined"
          ? localStorage.getItem(STORAGE_KEY)
          : null;

      setUsers(data);
      setError(null);
      setActiveUserIdState((current) =>
        pickActiveUserId(data, current ?? stored),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch("/api/users");
        if (!res.ok) throw new Error("Failed to load users");
        const data = (await res.json()) as UserSummary[];
        if (cancelled) return;

        const stored = localStorage.getItem(STORAGE_KEY);
        setUsers(data);
        setError(null);
        setActiveUserIdState((current) =>
          pickActiveUserId(data, current ?? stored),
        );
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load users");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const setActiveUserId = useCallback((id: string) => {
    setActiveUserIdState(id);
    localStorage.setItem(STORAGE_KEY, id);
  }, []);

  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId) ?? null,
    [users, activeUserId],
  );

  const value = useMemo(
    () => ({
      users,
      activeUser,
      setActiveUserId,
      loading,
      error,
      refreshUsers,
    }),
    [users, activeUser, setActiveUserId, loading, error, refreshUsers],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error("useUser must be used within UserProvider");
  }
  return ctx;
}
