"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Share2, Loader2, MessageSquare } from "lucide-react";
import { CommentsSidebar } from "@/components/CommentsSidebar";
import { ExportMenu } from "@/components/ExportMenu";
import { ShareModal } from "@/components/ShareModal";
import { UploadButton } from "@/components/UploadButton";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import { useToast } from "@/context/ToastContext";
import { useUser } from "@/context/UserContext";
import { apiFetch } from "@/lib/api-client";
import type { DocumentDetail, DocumentShareSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

export function DocumentEditor({ documentId }: { documentId: string }) {
  const { activeUser, users, loading: userLoading } = useUser();
  const { toast } = useToast();
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [shareOpen, setShareOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const savedToastArmed = useRef(false);

  const contentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestContent = useRef("");
  const latestTitle = useRef("");
  const activeUserId = activeUser?.id;
  const loadKey =
    activeUserId && documentId ? `${activeUserId}:${documentId}` : null;
  const loading = !loadKey || loadedKey !== loadKey;

  useEffect(() => {
    if (!activeUserId || !documentId) return;

    let cancelled = false;
    const key = `${activeUserId}:${documentId}`;

    if (contentTimer.current) clearTimeout(contentTimer.current);
    if (titleTimer.current) clearTimeout(titleTimer.current);
    savedToastArmed.current = false;

    void (async () => {
      try {
        const data = await apiFetch<DocumentDetail>(
          `/api/documents/${documentId}`,
          activeUserId,
        );
        if (cancelled) return;
        setDoc(data);
        setTitle(data.title);
        setContent(data.content);
        latestTitle.current = data.title;
        latestContent.current = data.content;
        setSaveStatus("saved");
        setError(null);
        setLoadedKey(key);
      } catch (err) {
        if (cancelled) return;
        setDoc(null);
        setError(
          err instanceof Error ? err.message : "Failed to load document",
        );
        setLoadedKey(key);
      }
    })();

    return () => {
      cancelled = true;
      if (contentTimer.current) clearTimeout(contentTimer.current);
      if (titleTimer.current) clearTimeout(titleTimer.current);
    };
  }, [activeUserId, documentId]);

  async function persist(partial: { title?: string; content?: string }) {
    if (!activeUser || !doc?.canEdit) return;
    setSaveStatus("saving");
    try {
      const updated = await apiFetch<DocumentDetail>(
        `/api/documents/${documentId}`,
        activeUser.id,
        {
          method: "PATCH",
          body: JSON.stringify(partial),
        },
      );
      setDoc((prev) =>
        prev
          ? {
              ...prev,
              title: updated.title,
              content: updated.content,
              updatedAt: updated.updatedAt,
              shares: updated.shares,
            }
          : updated,
      );
      setSaveStatus("saved");
      if (savedToastArmed.current) {
        toast({ message: "Document saved", tone: "success", durationMs: 2000 });
        savedToastArmed.current = false;
      }
    } catch (err) {
      setSaveStatus("error");
      const message = err instanceof Error ? err.message : "Save failed";
      setError(message);
      toast({ message, tone: "error" });
    }
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    latestTitle.current = value;
    if (!doc?.canEdit) return;
    setSaveStatus("unsaved");
    savedToastArmed.current = true;
    if (titleTimer.current) clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(() => {
      void persist({ title: latestTitle.current });
    }, 1000);
  }

  function handleContentChange(html: string) {
    setContent(html);
    latestContent.current = html;
    if (!doc?.canEdit) return;
    setSaveStatus("unsaved");
    savedToastArmed.current = true;
    if (contentTimer.current) clearTimeout(contentTimer.current);
    contentTimer.current = setTimeout(() => {
      void persist({ content: latestContent.current });
    }, 1000);
  }

  function handleSharesChange(shares: DocumentShareSummary[]) {
    setDoc((prev) => (prev ? { ...prev, shares } : prev));
  }

  if (userLoading || !activeUser || loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading document…
      </div>
    );
  }

  if (error && !doc) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-sky-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (!doc) return null;

  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-zinc-200 bg-white no-print">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Docs
          </Link>

          <input
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            readOnly={!doc.canEdit}
            className={cn(
              "min-w-0 flex-1 bg-transparent text-lg font-semibold text-zinc-900 outline-none",
              "rounded-md px-2 py-1 focus:bg-zinc-50",
              !doc.canEdit && "cursor-default",
            )}
            aria-label="Document title"
          />

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "text-xs font-medium",
                saveStatus === "saved" && "text-emerald-600",
                saveStatus === "saving" && "text-sky-600",
                saveStatus === "unsaved" && "text-zinc-400",
                saveStatus === "error" && "text-red-600",
              )}
              aria-live="polite"
            >
              {saveStatus === "saved" && "Saved"}
              {saveStatus === "saving" && "Saving…"}
              {saveStatus === "unsaved" && "Unsaved"}
              {saveStatus === "error" && "Save failed"}
            </span>

            <UploadButton compact showHelper={false} />
            <ExportMenu title={title} contentHtml={content} />

            <button
              type="button"
              onClick={() => setCommentsOpen((v) => !v)}
              aria-pressed={commentsOpen}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors",
                commentsOpen
                  ? "border-sky-200 bg-sky-50 text-sky-700"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
              )}
            >
              <MessageSquare className="h-4 w-4" />
              Comments
            </button>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-sky-700"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>
      </div>

      <div className="document-print-surface flex-1 bg-[radial-gradient(ellipse_at_top,_#f8fafc_0%,_#eef2f7_55%,_#e8edf5_100%)] px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <h1 className="print-only mb-6 hidden text-3xl font-bold text-zinc-900">
            {title}
          </h1>
          {error && (
            <p className="mb-3 text-sm text-red-600 no-print" role="alert">
              {error}
            </p>
          )}
          <TiptapEditor
            key={`${documentId}-${activeUser.id}`}
            resetKey={`${documentId}-${activeUser.id}`}
            content={content}
            editable={doc.canEdit}
            onChange={handleContentChange}
          />
        </div>
      </div>

      <CommentsSidebar
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        documentId={documentId}
        activeUserId={activeUser.id}
      />

      {shareOpen ? (
        <ShareModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          documentId={documentId}
          owner={doc.owner}
          shares={doc.shares}
          canShare={doc.canShare}
          activeUserId={activeUser.id}
          allUsers={users}
          onSharesChange={handleSharesChange}
        />
      ) : null}
    </div>
  );
}
