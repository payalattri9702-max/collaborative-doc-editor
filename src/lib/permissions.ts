import type { AccessRole, ShareRole } from "@/lib/types";

export type DocumentAccessSnapshot = {
  ownerId: string;
  shares: Array<{ userId: string; role: string }>;
};

/**
 * Pure permission helper: resolve a user's access role for a document.
 * Returns null when the user has no access.
 */
export function resolveDocumentRole(
  document: DocumentAccessSnapshot | null | undefined,
  userId: string,
): AccessRole | null {
  if (!document) return null;

  if (document.ownerId === userId) {
    return "owner";
  }

  const share = document.shares.find((s) => s.userId === userId);
  if (!share) return null;

  if (share.role === "viewer" || share.role === "editor") {
    return share.role as ShareRole;
  }

  return null;
}

export function canEdit(role: AccessRole | null) {
  return role === "owner" || role === "editor";
}

export function canShare(role: AccessRole | null) {
  return role === "owner";
}

export function isReadOnly(role: AccessRole | null) {
  return role === "viewer";
}

export function hasAccess(role: AccessRole | null) {
  return role !== null;
}
