import { describe, expect, it } from "vitest";
import {
  markdownToHtml,
  parseUploadedFile,
  plainTextToHtml,
} from "@/lib/parse-file";

describe("plainTextToHtml", () => {
  it("wraps paragraphs separated by blank lines", () => {
    const html = plainTextToHtml("Hello world.\n\nSecond paragraph.");

    expect(html).toBe("<p>Hello world.</p><p>Second paragraph.</p>");
  });

  it("escapes HTML special characters", () => {
    const html = plainTextToHtml('A <b>bold</b> & "quoted" line');

    expect(html).toContain("&lt;b&gt;");
    expect(html).toContain("&amp;");
    expect(html).toContain("&quot;");
    expect(html).not.toContain("<b>");
  });

  it("converts single newlines inside a paragraph to <br>", () => {
    const html = plainTextToHtml("Line one\nLine two");

    expect(html).toBe("<p>Line one<br>Line two</p>");
  });

  it("returns an empty paragraph for blank input", () => {
    expect(plainTextToHtml("")).toBe("<p></p>");
    expect(plainTextToHtml("   \n\n  ")).toBe("<p></p>");
  });
});

describe("markdownToHtml", () => {
  it("converts headings, emphasis, and lists into editor HTML", () => {
    const md = [
      "# Title",
      "",
      "This is **bold** and *italic*.",
      "",
      "- First",
      "- Second",
      "",
      "1. One",
      "2. Two",
    ].join("\n");

    const html = markdownToHtml(md);

    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<li>First</li>");
    expect(html).toContain("<ol>");
    expect(html).toContain("<li>One</li>");
  });

  it("returns an empty paragraph for blank markdown", () => {
    expect(markdownToHtml("")).toBe("<p></p>");
  });
});

describe("parseUploadedFile", () => {
  it("parses a .txt file into titled HTML content", async () => {
    const file = new File(["Hello from text.\n\nAnother block."], "notes.txt", {
      type: "text/plain",
    });

    const result = await parseUploadedFile(file);

    expect(result.title).toBe("notes");
    expect(result.content).toBe(
      "<p>Hello from text.</p><p>Another block.</p>",
    );
  });

  it("parses a .md file into titled HTML content", async () => {
    const file = new File(
      ["## Meeting\n\n- Agenda item\n- Follow ups"],
      "standup.md",
      { type: "text/markdown" },
    );

    const result = await parseUploadedFile(file);

    expect(result.title).toBe("standup");
    expect(result.content).toContain("<h2>Meeting</h2>");
    expect(result.content).toContain("<li>Agenda item</li>");
    expect(result.content).toContain("<li>Follow ups</li>");
  });

  it("rejects unsupported file types", async () => {
    const file = new File(["{}"], "data.json", { type: "application/json" });

    await expect(parseUploadedFile(file)).rejects.toThrow(
      /Unsupported file type/i,
    );
  });
});
