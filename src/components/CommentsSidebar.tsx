"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, X } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { apiFetch } from "@/lib/api-client";
import type { CommentItem } from "@/lib/types";
import { cn, formatCommentTimestamp, userInitial } from "@/lib/utils";

type CommentsSidebarProps = {
  open: boolean;
  onClose: () => void;
  documentId: string;
  activeUserId: string;
};

export function CommentsSidebar({
  open,
  onClose,
  documentId,
  activeUserId,
}: CommentsSidebarProps) {
  const { toast } = useToast();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const loadKey = `${activeUserId}:${documentId}`;
  const isLoading = open && loadedKey !== loadKey;

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    void (async () => {
      setLoading(true);
      try {
        const data = await apiFetch<CommentItem[]>(
          `/api/documents/${documentId}/comments`,
          activeUserId,
        );
        if (cancelled) return;
        setComments(data);
        setLoadedKey(loadKey);
      } catch (err) {
        if (cancelled) return;
        toast({
          message:
            err instanceof Error ? err.message : "Failed to load comments",
          tone: "error",
        });
        setLoadedKey(loadKey);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, documentId, activeUserId, loadKey, toast]);

  useEffect(() => {
    if (!open || loading) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, loading, comments.length]);

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || posting) return;

    setPosting(true);
    try {
      const created = await apiFetch<CommentItem>(
        `/api/documents/${documentId}/comments`,
        activeUserId,
        {
          method: "POST",
          body: JSON.stringify({ text: trimmed }),
        },
      );
      setComments((prev) => [...prev, created]);
      setText("");
      toast({ message: "Comment posted", tone: "success", durationMs: 2000 });
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : "Failed to post comment",
        tone: "error",
      });
    } finally {
      setPosting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close comments"
        className={cn(
          "fixed inset-0 z-40 bg-zinc-900/20 transition-opacity no-print",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "fixed top-0 right-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-zinc-200 bg-white shadow-xl transition-transform duration-200 ease-out no-print",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
        aria-label="Document comments"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-semibold text-zinc-900">Comments</h2>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">
              {comments.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close comments sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3">
          {isLoading || loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading comments…
            </div>
          ) : comments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-8 text-center">
              <MessageSquare className="mx-auto mb-2 h-5 w-5 text-zinc-300" />
              <p className="text-sm font-medium text-zinc-600">No comments yet</p>
              <p className="mt-1 text-xs text-zinc-400">
                Editors and viewers can leave feedback here.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {comments.map((comment) => (
                <li key={comment.id} className="flex gap-3">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700"
                    aria-hidden
                  >
                    {userInitial(comment.user.name, comment.user.avatar)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-medium text-zinc-900">
                        {comment.user.name}
                      </span>
                      <time
                        dateTime={comment.createdAt}
                        className="text-xs text-zinc-400"
                        title={new Date(comment.createdAt).toLocaleString()}
                      >
                        {formatCommentTimestamp(comment.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                      {comment.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={(e) => void submitComment(e)}
          className="border-t border-zinc-200 bg-zinc-50/80 p-3"
        >
          <label htmlFor="comment-input" className="sr-only">
            Add a comment
          </label>
          <textarea
            id="comment-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Add a comment…"
            className="w-full resize-none rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs text-zinc-400">{text.length}/2000</span>
            <button
              type="submit"
              disabled={posting || !text.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
            >
              {posting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Post
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
