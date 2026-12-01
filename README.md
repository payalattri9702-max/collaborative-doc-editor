# Collabortive Docs

A lightweight, AI-native Google Docs–style editor built with Next.js App Router. Reviewers can switch between three mock users (Alice, Bob, Charlie), create and edit rich-text documents, share them with role-based permissions, upload files, export content, leave comments, and receive share notifications.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | **Next.js** (App Router) + TypeScript |
| Editor | **Tiptap** (StarterKit + Underline + Placeholder) |
| Styling | **Tailwind CSS** |
| Database | **Neon Postgres** via **Prisma ORM** |
| Uploads | Native text/markdown parsing + **mammoth** for `.docx` |
| Tests | **Vitest** |

## Core features

- **Mock auth switcher** — persistent navbar toggle between Alice, Bob, and Charlie; all API calls send `x-user-id`
- **Document CRUD** — dashboard with *My Documents* and *Shared with Me*; create blank docs or upload files
- **Rich-text editor** — bold, italic, underline, H1–H3, lists, clear formatting; debounced auto-save (~1s) with Saved / Saving status
- **Sharing** — owner grants Viewer or Editor access, revokes access; viewers are read-only
- **File upload** — `.txt`, `.md`, and `.docx` → new document titled from the filename
- **Export** — download as Markdown (`.md`) or Print / Save as PDF
- **Comments** — document-level sidebar; owners, editors, and viewers can post
- **Share toasts** — recent shares (≤ 5 minutes, once per share) notify the active user on the dashboard
- **Automated tests** — permission helpers + file parser coverage via Vitest

## Prerequisites

- Node.js 20+
- A Postgres database (e.g. [Neon](https://neon.tech))

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"
```

Use your Neon (or other Postgres) connection string.

### 3. Push schema & seed data

```bash
npx prisma db push
npx prisma db seed
```

Seed creates:

- **Alice** — `alice@example.com`
- **Bob** — `bob@example.com`
- **Charlie** — `charlie@example.com`
- Sample owned and shared documents

### 4. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Running tests

```bash
npm test
```

Or:

```bash
npx vitest run
```

Watch mode:

```bash
npm run test:watch
```

## Useful scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run build` / `npm start` | Production build & serve |
| `npm test` | Run Vitest once |
| `npm run db:push` | Sync Prisma schema to the database |
| `npm run db:seed` | Seed users and sample docs |
| `npm run db:studio` | Open Prisma Studio |

## File upload formats

| Format | Handling |
| --- | --- |
| `.txt` | Plain text → HTML paragraphs |
| `.md` / `.markdown` | Lightweight Markdown → HTML (headings, lists, bold/italic) |
| `.docx` | Converted to HTML with **mammoth** |

Unsupported types are rejected with a clear error.

## Project layout (high level)

```
src/
  app/                 # App Router pages + API route handlers
  components/          # UI (editor, dashboard, share modal, comments, …)
  context/             # User, Toast, Notification providers
  lib/                 # Prisma client, permissions, parsers, export helpers
prisma/
  schema.prisma
  seed.ts
tests/
  sharing.test.ts
  file-parser.test.ts
```

## Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — system design, sharing model, tradeoffs
- [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) — how Cursor / Composer was used
- [`SUBMISSION.md`](./SUBMISSION.md) — assessment submission inventory
