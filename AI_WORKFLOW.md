# AI workflow

## Tools used

- **Cursor Pro** with **Composer** (agent mode) as the primary pair-programming environment
- Project context via App Router / Prisma schema / existing package versions
- Terminal for Prisma (`db push`, `db seed`, `generate`) and Vitest runs
- Manual verification in the browser across the Alice / Bob / Charlie switcher

## Where AI materially sped up work

| Area | Acceleration |
| --- | --- |
| **Next.js scaffolding** | Dashboard, `/doc/[id]` editor shell, layout providers, and API route skeletons in one coherent pass |
| **Tiptap toolbar** | StarterKit + Underline wiring, Tailwind toolbar buttons, editable vs viewer read-only mode |
| **File parsers** | Plain text / Markdown → HTML converters and mammoth-backed `.docx` upload path |
| **Sharing UI & APIs** | Share modal, grant/revoke handlers, permission checks on PATCH/DELETE |
| **Comments sidebar** | Schema + route handlers + slide-over UI with avatar initials and timestamps |
| **Vitest suite** | `tests/sharing.test.ts` and `tests/file-parser.test.ts` generated against pure helpers |
| **Assessment docs** | Structured README / architecture / submission packaging |

AI was most valuable for **boilerplate density** (CRUD routes, form handling, consistent Tailwind patterns) and for **keeping modules consistent** once product rules (roles, debounce, upload formats) were specified.

## What AI output was rejected or changed

| Issue | Correction |
| --- | --- |
| Drift toward **Prisma 7 / experimental v8** patterns (`prisma-client` generator, required driver adapters, `url` banned from schema) | Locked to **Prisma 5.22** + `prisma-client-js` with `url = env("DATABASE_URL")` for Neon |
| Suggested **`@prisma/adapter-pg` + `pg` Pool** client wiring unsuitable after the downgrade | Simplified `PrismaClient` singleton without adapters |
| **Wrong / missing CLI** collisions (`@prisma/composer` / Platform CLI stealing `prisma` commands) | Used version-pinned `npx prisma@5.22.0` and local `node_modules` binaries |
| Schema missing **`DATABASE_URL`** after a Prisma 7-style config split | Restored `url` in `schema.prisma` and verified with `db push` / `seed` |
| Permission logic buried only inside Prisma-backed `getDocumentAccess` | Extracted **`src/lib/permissions.ts`** pure helpers so Vitest stays deterministic and DB-free |
| Over-eager deps or UI chrome | Kept the existing toast system instead of adding Sonner/react-hot-toast; avoided unused packages |

Human judgment stayed on product scope (what to ship in four hours), dependency versions that actually ran against Neon, and UX details (Parsing… states, export print CSS, anti-spam share toasts).

## Reliability verification

### Automated

```bash
npm test
```

- **14 passing tests** across:
  - Owner / editor / viewer / unrelated access
  - Plain text & Markdown HTML conversion
  - `parseUploadedFile` for `.txt` / `.md` and unsupported-type rejection

### Manual

- Switch Alice → Bob → Charlie on dashboard and editor
- Create, rename, delete owned docs; confirm shared lists
- Share as owner; confirm editor can edit and viewer is read-only
- Upload `.txt` / `.md` / `.docx`; confirm title + content
- Export Markdown and Print preview (chrome hidden)
- Post comments as viewer and editor
- Confirm recent-share toasts fire once and do not spam on reload

Together, automated helpers plus multi-user manual passes were used as the gate before treating the build as review-ready.
