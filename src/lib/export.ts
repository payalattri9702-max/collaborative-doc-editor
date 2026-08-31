/**
 * Convert a limited HTML subset (Tiptap output) into Markdown.
 */
export function htmlToMarkdown(html: string): string {
  if (typeof window === "undefined") {
    return stripTags(html);
  }

  const doc = new DOMParser().parseFromString(
    html || "<p></p>",
    "text/html",
  );
  const parts: string[] = [];

  for (const node of Array.from(doc.body.childNodes)) {
    const chunk = serializeBlock(node);
    if (chunk) parts.push(chunk);
  }

  return parts.join("\n\n").trim() + "\n";
}

function serializeBlock(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").trim();
  }
  if (!(node instanceof HTMLElement)) return "";

  const tag = node.tagName.toLowerCase();

  if (tag === "h1") return `# ${inline(node)}`;
  if (tag === "h2") return `## ${inline(node)}`;
  if (tag === "h3") return `### ${inline(node)}`;
  if (tag === "p") return inline(node);
  if (tag === "ul") {
    return Array.from(node.children)
      .map((li) => `- ${inline(li)}`)
      .join("\n");
  }
  if (tag === "ol") {
    return Array.from(node.children)
      .map((li, i) => `${i + 1}. ${inline(li)}`)
      .join("\n");
  }
  if (tag === "blockquote") {
    return inline(node)
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
  }
  if (tag === "pre") {
    return `\`\`\`\n${node.textContent ?? ""}\n\`\`\``;
  }
  if (tag === "hr") return "---";

  return inline(node);
}

function inline(el: Element): string {
  let out = "";
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      out += child.textContent ?? "";
      continue;
    }
    if (!(child instanceof HTMLElement)) continue;
    const tag = child.tagName.toLowerCase();
    if (tag === "strong" || tag === "b") {
      out += `**${inline(child)}**`;
    } else if (tag === "em" || tag === "i") {
      out += `*${inline(child)}*`;
    } else if (tag === "u") {
      out += inline(child);
    } else if (tag === "code") {
      out += `\`${child.textContent ?? ""}\``;
    } else if (tag === "br") {
      out += "\n";
    } else if (tag === "a") {
      const href = child.getAttribute("href") ?? "";
      out += `[${inline(child)}](${href})`;
    } else {
      out += inline(child);
    }
  }
  return out.trim();
}

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function downloadTextFile(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function slugifyFilename(title: string) {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "document";
}
