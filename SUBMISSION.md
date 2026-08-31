# Submission

## Candidate

**Name:** Payal

## Links

| Item | URL |
| --- | --- |
| **Live URL** | *https://ajaia-doc-editor-nu.vercel.app* |
| **Repository** | *https://github.com/payalattri9702-max/ajaia-doc-editor* |
| **Video walkthrough** | *https://drive.google.com/file/d/1pWlleW1Sz1rNB35cbe-HzMYTkXDR68OE/view?usp=sharing* |

## Deliverables inventory

### Application

- [x] Next.js App Router doc editor (dashboard + `/doc/[id]`)
- [x] Mock user switcher (Alice, Bob, Charlie) with `x-user-id` API auth
- [x] Document CRUD + auto-save rich text (Tiptap)
- [x] Sharing (Owner / Editor / Viewer) with grant & revoke UI
- [x] File upload (`.txt`, `.md`, `.docx`)
- [x] Export (Markdown download + Print / PDF)
- [x] Document-level comments sidebar
- [x] Share notification toasts (recent grants, anti-spam)
- [x] Neon Postgres + Prisma schema / seed

### Documentation (this repo)

- [x] [`README.md`](./README.md) — overview, setup, tests, upload formats
- [x] [`ARCHITECTURE.md`](./ARCHITECTURE.md) — design, sharing model, tradeoffs
- [x] [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) — Cursor/Composer usage, rejects, verification
- [x] [`SUBMISSION.md`](./SUBMISSION.md) — candidate info & inventory (this file)

### Tests

- [x] `tests/sharing.test.ts`
- [x] `tests/file-parser.test.ts`
- [x] `npm test` / `npx vitest run` (14 passing)

### Ops / config

- [x] `prisma/schema.prisma` (+ Comment, DocumentShare, Document, User)
- [x] `prisma/seed.ts`
- [x] `vitest.config.mts`
- [x] `.env` pattern documented (`DATABASE_URL`)

## How to review quickly

1. Open the live URL (or run locally per README).
2. Use the navbar to switch users and open *Shared with Me*.
3. As owner: Share → Editor / Viewer; confirm read-only for viewers.
4. Upload a small `.md` or `.txt`; export Markdown; open Comments.
5. Run `npm test` in the repository.
