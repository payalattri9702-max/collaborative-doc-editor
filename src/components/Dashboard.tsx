"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FilePlus2,
  FileText,
  Users,
  Loader2,
} from "lucide-react";
import { DocumentActionsMenu } from "@/components/DocumentActionsMenu";
import { UploadButton } from "@/components/UploadButton";
import { useToast } from "@/context/ToastContext";
import { useNotifications } from "@/context/NotificationContext";
import { useUser } from "@/context/UserContext";
import { apiFetch } from "@/lib/api-client";
import type { DocumentListItem } from "@/lib/types";
import { cn, formatRelativeDate } from "@/lib/utils";

type DocumentsResponse = {
  owned: DocumentListItem[];
  shared: DocumentListItem[];
};

function DocumentRow({
  doc,
  showOwner,
  onRename,
  onDelete,
}: {
  doc: DocumentListItem;
  showOwner?: boolean;
  onRename?: (id: string, title: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(doc.title);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!renaming) return;
    queueMicrotask(() => inputRef.current?.select());
  }, [renaming]);

  function startRename() {
    setDraft(doc.title);
    setRenaming(true);
  }

  async function submitRename() {
    if (!onRename) return;
    const next = draft.trim() || "Untitled Document";
    if (next === doc.title) {
      setRenaming(false);
      return;
    }
    setBusy(true);
    try {
      await onRename(doc.id, next);
      setRenaming(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="group flex items-center gap-2 rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-zinc-200 hover:bg-white">
      {renaming ? (
        <form
          className="flex min-w-0 flex-1 items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submitRename();
          }}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
            <FileText className="h-4 w-4" />
          </span>
          <input
            ref={inputRef}
            value={draft}
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => void submitRename()}
            className="min-w-0 flex-1 rounded-md border border-sky-200 bg-white px-2 py-1.5 text-sm font-medium text-zinc-900 outline-none ring-2 ring-sky-100"
            aria-label="Rename document"
          />
        </form>
      ) : (
        <Link
          href={`/doc/${doc.id}`}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
            <FileText className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-zinc-900">
              {doc.title}
            </span>
            <span className="mt-0.5 block truncate text-xs text-zinc-500">
              {showOwner ? `Owned by ${doc.owner.name} · ` : null}
              Updated {formatRelativeDate(doc.updatedAt)}
              {doc.role !== "owner" ? ` · ${doc.role}` : null}
            </span>
          </span>
        </Link>
      )}

      {onRename && onDelete && !renaming && (
        <DocumentActionsMenu
          onRenameRequest={startRename}
          onDelete={() => onDelete(doc.id)}
        />
      )}
    </li>
  );
}

export function Dashboard() {
  const router = useRouter();
  const { activeUser, loading: userLoading } = useUser();
  const { toast } = useToast();
  const { notifyRecentShares } = useNotifications();
  const [owned, setOwned] = useState<DocumentListItem[]>([]);
  const [shared, setShared] = useState<DocumentListItem[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeUserId = activeUser?.id;
  const loading = !activeUserId || loadedFor !== activeUserId;

  useEffect(() => {
    if (!activeUserId) return;

    let cancelled = false;

    void (async () => {
      try {
        const data = await apiFetch<DocumentsResponse>(
          "/api/documents",
          activeUserId,
        );
        if (cancelled) return;
        setOwned(data.owned);
        setShared(data.shared);
        setError(null);
        setLoadedFor(activeUserId);
        notifyRecentShares(activeUserId, data.shared);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load documents",
        );
        setLoadedFor(activeUserId);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeUserId, notifyRecentShares]);

  async function createDocument() {
    if (!activeUser) return;
    setCreating(true);
    setError(null);
    try {
      const doc = await apiFetch<{ id: string }>(
        "/api/documents",
        activeUser.id,
        {
          method: "POST",
          body: JSON.stringify({ title: "Untitled Document", content: "" }),
        },
      );
      toast({ message: "Document created", tone: "success" });
      router.push(`/doc/${doc.id}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create document";
      setError(message);
      toast({ message, tone: "error" });
      setCreating(false);
    }
  }

  async function renameDocument(id: string, title: string) {
    if (!activeUser) return;
    try {
      const updated = await apiFetch<{ title: string; updatedAt: string }>(
        `/api/documents/${id}`,
        activeUser.id,
        {
          method: "PATCH",
          body: JSON.stringify({ title }),
        },
      );
      setOwned((prev) =>
        prev.map((d) =>
          d.id === id
            ? { ...d, title: updated.title, updatedAt: updated.updatedAt }
            : d,
        ),
      );
      toast({ message: "Document renamed", tone: "success" });
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : "Failed to rename",
        tone: "error",
      });
      throw err;
    }
  }

  async function deleteDocument(id: string) {
    if (!activeUser) return;
    if (!confirm("Delete this document? This cannot be undone.")) return;
    try {
      await apiFetch(`/api/documents/${id}`, activeUser.id, {
        method: "DELETE",
      });
      setOwned((prev) => prev.filter((d) => d.id !== id));
      toast({ message: "Document deleted", tone: "success" });
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : "Failed to delete",
        tone: "error",
      });
    }
  }

  if (userLoading || !activeUser) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-zinc-500">
        Loading workspace…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Documents
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Signed in as {activeUser.name}. Switch users anytime from the
            navbar.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <UploadButton />
          <button
            type="button"
            disabled={creating}
            onClick={() => void createDocument()}
            className="inline-flex h-[38px] items-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FilePlus2 className="h-4 w-4" />
            )}
            New Document
          </button>
        </div>
      </div>

      {error && (
        <p
          className="mb-4 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}

      <section className="mb-10">
        <div className="mb-3 flex items-center gap-2">
          <FileText className="h-4 w-4 text-sky-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            My Documents
          </h2>
        </div>
        <div
          className={cn(
            "rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-2",
            loading && "min-h-24 animate-pulse",
          )}
        >
          {!loading && owned.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-zinc-500">
              No documents yet. Create one or upload a .txt, .md, or .docx file.
            </p>
          ) : (
            <ul>
              {owned.map((doc) => (
                <DocumentRow
                  key={doc.id}
                  doc={doc}
                  onRename={renameDocument}
                  onDelete={deleteDocument}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Users className="h-4 w-4 text-sky-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Shared with Me
          </h2>
        </div>
        <div
          className={cn(
            "rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-2",
            loading && "min-h-24 animate-pulse",
          )}
        >
          {!loading && shared.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-zinc-500">
              Nothing shared with you yet.
            </p>
          ) : (
            <ul>
              {shared.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} showOwner />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
