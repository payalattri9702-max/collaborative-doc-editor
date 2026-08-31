"use client";

import { useMemo, useState } from "react";
import { X, UserPlus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";
import type {
  DocumentShareSummary,
  ShareRole,
  UserSummary,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type ShareModalProps = {
  open: boolean;
  onClose: () => void;
  documentId: string;
  owner: UserSummary;
  shares: DocumentShareSummary[];
  canShare: boolean;
  activeUserId: string;
  allUsers: UserSummary[];
  onSharesChange: (shares: DocumentShareSummary[]) => void;
};

function ShareForm({
  documentId,
  owner,
  shares,
  canShare,
  activeUserId,
  allUsers,
  onSharesChange,
  onClose,
}: Omit<ShareModalProps, "open">) {
  const { toast } = useToast();
  const unsharedUsers = useMemo(
    () =>
      allUsers.filter(
        (u) => u.id !== owner.id && !shares.some((s) => s.user.id === u.id),
      ),
    [allUsers, owner.id, shares],
  );

  const [selectedUserId, setSelectedUserId] = useState(
    () => unsharedUsers[0]?.id ?? "",
  );
  const [role, setRole] = useState<ShareRole>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveUserId = unsharedUsers.some((u) => u.id === selectedUserId)
    ? selectedUserId
    : (unsharedUsers[0]?.id ?? "");

  async function grantAccess() {
    if (!effectiveUserId) return;
    setBusy(true);
    setError(null);
    try {
      const share = await apiFetch<DocumentShareSummary>(
        `/api/documents/${documentId}/share`,
        activeUserId,
        {
          method: "POST",
          body: JSON.stringify({ userId: effectiveUserId, role }),
        },
      );
      onSharesChange([...shares, share]);
      toast({
        message: `Shared with ${share.user.name} as ${share.role}`,
        tone: "success",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to grant access");
    } finally {
      setBusy(false);
    }
  }

  async function revokeAccess(shareId: string) {
    setBusy(true);
    setError(null);
    try {
      const revoked = shares.find((s) => s.id === shareId);
      await apiFetch<{ ok: boolean }>(
        `/api/documents/${documentId}/share?shareId=${shareId}`,
        activeUserId,
        { method: "DELETE" },
      );
      onSharesChange(shares.filter((s) => s.id !== shareId));
      toast({
        message: revoked
          ? `Removed access for ${revoked.user.name}`
          : "Access revoked",
        tone: "success",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke access");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-zinc-900/40 backdrop-blur-[1px]"
        aria-label="Close share modal"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="share-modal-title"
              className="text-lg font-semibold text-zinc-900"
            >
              Share document
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Manage who can view or edit this file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2.5">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            Owner
          </p>
          <p className="mt-0.5 text-sm font-medium text-zinc-900">
            {owner.name}{" "}
            <span className="font-normal text-zinc-500">({owner.email})</span>
          </p>
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
            People with access
          </p>
          {shares.length === 0 ? (
            <p className="text-sm text-zinc-500">No one else has access yet.</p>
          ) : (
            <ul className="space-y-2">
              {shares.map((share) => (
                <li
                  key={share.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {share.user.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {share.user.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium capitalize",
                        share.role === "editor"
                          ? "bg-sky-50 text-sky-700"
                          : "bg-zinc-100 text-zinc-600",
                      )}
                    >
                      {share.role}
                    </span>
                    {canShare && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void revokeAccess(share.id)}
                        className="rounded-md p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                        aria-label={`Revoke access for ${share.user.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {canShare ? (
          <div className="space-y-3 rounded-xl border border-dashed border-zinc-200 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
              Grant access
            </p>
            {unsharedUsers.length === 0 ? (
              <p className="text-sm text-zinc-500">
                Everyone already has access.
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={effectiveUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  >
                    {unsharedUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as ShareRole)}
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  >
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={busy || !effectiveUserId}
                  onClick={() => void grantAccess()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  Grant Access
                </button>
              </>
            )}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">
            Only the owner can change sharing settings.
          </p>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export function ShareModal(props: ShareModalProps) {
  if (!props.open) return null;
  // Remount resets local form state each time the modal opens.
  return <ShareForm key={String(props.open)} {...props} />;
}
