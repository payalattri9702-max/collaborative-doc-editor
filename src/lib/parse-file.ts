import mammoth from "mammoth";

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function plainTextToHtml(text: string) {
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br>")}</p>`);

  return paragraphs.join("") || "<p></p>";
}

export function markdownToHtml(text: string) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let inList: "ul" | "ol" | null = null;

  const closeList = () => {
    if (inList) {
      html.push(`</${inList}>`);
      inList = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const ul = /^[-*]\s+(.*)$/.exec(line);
    const ol = /^(\d+)\.\s+(.*)$/.exec(line);

    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${inlineMd(heading[2])}</h${level}>`);
      continue;
    }

    if (ul) {
      if (inList !== "ul") {
        closeList();
        html.push("<ul>");
        inList = "ul";
      }
      html.push(`<li>${inlineMd(ul[1])}</li>`);
      continue;
    }

    if (ol) {
      if (inList !== "ol") {
        closeList();
        html.push("<ol>");
        inList = "ol";
      }
      html.push(`<li>${inlineMd(ol[2])}</li>`);
      continue;
    }

    closeList();
    if (!line.trim()) continue;
    html.push(`<p>${inlineMd(line)}</p>`);
  }

  closeList();
  return html.join("") || "<p></p>";
}

function inlineMd(text: string) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
}

export async function parseUploadedFile(file: File): Promise<{
  title: string;
  content: string;
}> {
  const name = file.name.replace(/\.[^.]+$/, "") || "Uploaded Document";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (ext === "docx") {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await mammoth.convertToHtml({ buffer });
    return { title: name, content: result.value || "<p></p>" };
  }

  const text = await file.text();

  if (ext === "md" || ext === "markdown") {
    return { title: name, content: markdownToHtml(text) };
  }

  if (ext === "txt" || ext === "text") {
    return { title: name, content: plainTextToHtml(text) };
  }

  throw new Error("Unsupported file type. Use .txt, .md, or .docx");
}
