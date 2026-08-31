"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useUser } from "@/context/UserContext";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const ACCEPT =
  ".txt,.md,.markdown,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type UploadButtonProps = {
  className?: string;
  /** Compact label for tight toolbars (editor). */
  compact?: boolean;
  showHelper?: boolean;
};

export function UploadButton({
  className,
  compact = false,
  showHelper = true,
}: UploadButtonProps) {
  const router = useRouter();
  const { activeUser } = useUser();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);

  async function uploadFile(file: File) {
    if (!activeUser) return;
    setParsing(true);
    toast({
      message: `Parsing “${file.name}”…`,
      tone: "info",
      durationMs: 4000,
    });
    try {
      const form = new FormData();
      form.append("file", file);
      const doc = await apiFetch<{ id: string; title: string }>(
        "/api/documents",
        activeUser.id,
        { method: "POST", body: form },
      );
      toast({
        message: `Created “${doc.title}” from upload`,
        tone: "success",
      });
      router.push(`/doc/${doc.id}`);
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : "Failed to upload file",
        tone: "error",
      });
      setParsing(false);
    }
  }

  const idleLabel = compact ? "Upload" : "Upload (.txt, .md, .docx)";

  return (
    <div className={cn("flex flex-col items-start gap-1", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void uploadFile(file);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={parsing || !activeUser}
        onClick={() => inputRef.current?.click()}
        title="Creates a new document from your file (.txt, .md, .docx)"
        aria-label="Upload file as a new document"
        className={cn(
          "inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50",
          compact ? "px-2.5 py-1.5" : "px-3 py-2",
        )}
      >
        {parsing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4" />
        )}
        {parsing ? "Parsing…" : idleLabel}
      </button>
      {showHelper && (
        <p className="max-w-[16rem] text-xs leading-snug text-zinc-400">
          Creates a new document from your file.
        </p>
      )}
    </div>
  );
}
