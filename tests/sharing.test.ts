import { describe, expect, it } from "vitest";
import {
  canEdit,
  canShare,
  hasAccess,
  isReadOnly,
  resolveDocumentRole,
  type DocumentAccessSnapshot,
} from "@/lib/permissions";

const OWNER_ID = "user-alice";
const EDITOR_ID = "user-bob";
const VIEWER_ID = "user-charlie";
const STRANGER_ID = "user-dave";

const document: DocumentAccessSnapshot = {
  ownerId: OWNER_ID,
  shares: [
    { userId: EDITOR_ID, role: "editor" },
    { userId: VIEWER_ID, role: "viewer" },
  ],
};

describe("resolveDocumentRole", () => {
  it("gives the owner full owner permissions", () => {
    const role = resolveDocumentRole(document, OWNER_ID);

    expect(role).toBe("owner");
    expect(hasAccess(role)).toBe(true);
    expect(canEdit(role)).toBe(true);
    expect(canShare(role)).toBe(true);
    expect(isReadOnly(role)).toBe(false);
  });

  it("allows a DocumentShare editor to edit but not share", () => {
    const role = resolveDocumentRole(document, EDITOR_ID);

    expect(role).toBe("editor");
    expect(hasAccess(role)).toBe(true);
    expect(canEdit(role)).toBe(true);
    expect(canShare(role)).toBe(false);
    expect(isReadOnly(role)).toBe(false);
  });

  it("treats a DocumentShare viewer as read-only", () => {
    const role = resolveDocumentRole(document, VIEWER_ID);

    expect(role).toBe("viewer");
    expect(hasAccess(role)).toBe(true);
    expect(canEdit(role)).toBe(false);
    expect(canShare(role)).toBe(false);
    expect(isReadOnly(role)).toBe(true);
  });

  it("denies access to an unrelated user", () => {
    const role = resolveDocumentRole(document, STRANGER_ID);

    expect(role).toBeNull();
    expect(hasAccess(role)).toBe(false);
    expect(canEdit(role)).toBe(false);
    expect(canShare(role)).toBe(false);
    expect(isReadOnly(role)).toBe(false);
  });

  it("returns null when the document is missing", () => {
    expect(resolveDocumentRole(null, OWNER_ID)).toBeNull();
    expect(resolveDocumentRole(undefined, OWNER_ID)).toBeNull();
  });
});
