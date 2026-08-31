import type { DocumentListItem } from "@/lib/types";

const STORAGE_PREFIX = "ajaia-notified-shares:";
export const RECENT_SHARE_WINDOW_MS = 5 * 60 * 1000;

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId}`;
}

function readNotifiedIds(userId: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

function writeNotifiedIds(userId: string, ids: Set<string>) {
  if (typeof window === "undefined") return;
  // Cap growth — keep the most recent ~200 share ids.
  const list = Array.from(ids).slice(-200);
  localStorage.setItem(storageKey(userId), JSON.stringify(list));
}

export function markSharesNotified(userId: string, shareIds: string[]) {
  if (shareIds.length === 0) return;
  const ids = readNotifiedIds(userId);
  for (const id of shareIds) ids.add(id);
  writeNotifiedIds(userId, ids);
}

/**
 * Returns shares granted within the last 5 minutes that have not already
 * triggered a toast for this user (persisted in localStorage).
 */
export function getUnseenRecentShares(
  userId: string,
  shared: DocumentListItem[],
  now = Date.now(),
): DocumentListItem[] {
  const notified = readNotifiedIds(userId);

  return shared.filter((doc) => {
    if (!doc.shareId || !doc.sharedAt) return false;
    if (notified.has(doc.shareId)) return false;
    const sharedAt = Date.parse(doc.sharedAt);
    if (Number.isNaN(sharedAt)) return false;
    return now - sharedAt <= RECENT_SHARE_WINDOW_MS;
  });
}
