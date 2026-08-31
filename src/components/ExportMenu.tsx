"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, Printer } from "lucide-react";
import {
  downloadTextFile,
  htmlToMarkdown,
  slugifyFilename,
} from "@/lib/export";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";

type ExportMenuProps = {
  title: string;
  contentHtml: string;
};

export function ExportMenu({ title, contentHtml }: ExportMenuProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function downloadMarkdown() {
    const md = htmlToMarkdown(contentHtml);
    const filename = `${slugifyFilename(title)}.md`;
    downloadTextFile(filename, md);
    toast({ message: `Downloaded ${filename}`, tone: "success" });
    setOpen(false);
  }

  function printDocument() {
    setOpen(false);
    window.print();
  }

  return (
    <div ref={rootRef} className="relative no-print">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50",
          open && "bg-zinc-50",
        )}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        Export
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-10 right-0 z-30 w-56 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
            onClick={downloadMarkdown}
          >
            <Download className="h-4 w-4 text-zinc-500" />
            Download as Markdown (.md)
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
            onClick={printDocument}
          >
            <Printer className="h-4 w-4 text-zinc-500" />
            Print / Save as PDF
          </button>
        </div>
      )}
    </div>
  );
}
