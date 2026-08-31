"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useToast } from "@/context/ToastContext";
import {
  getUnseenRecentShares,
  markSharesNotified,
} from "@/lib/share-notifications";
import type { DocumentListItem } from "@/lib/types";

type NotificationContextValue = {
  /**
   * Inspect "Shared with Me" docs for recent grants and toast once per share.
   * Safe to call on every dashboard load / user switch — deduped via localStorage.
   */
  notifyRecentShares: (userId: string, shared: DocumentListItem[]) => void;
};

const NotificationContext = createContext<NotificationContextValue | null>(
  null,
);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  const notifyRecentShares = useCallback(
    (userId: string, shared: DocumentListItem[]) => {
      const recent = getUnseenRecentShares(userId, shared);
      if (recent.length === 0) return;

      // Mark immediately so remounts / Strict Mode double-invokes don't spam.
      markSharesNotified(
        userId,
        recent
          .map((doc) => doc.shareId)
          .filter((id): id is string => Boolean(id)),
      );

      recent.forEach((doc, index) => {
        const message = `${doc.owner.name} shared '${doc.title}' with you.`;
        window.setTimeout(() => {
          toast({
            message,
            tone: "info",
            durationMs: 4500,
          });
        }, index * 350);
      });
    },
    [toast],
  );

  const value = useMemo(
    () => ({ notifyRecentShares }),
    [notifyRecentShares],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return ctx;
}
