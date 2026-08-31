# Architecture

## Summary

Ajaia Docs is a Next.js **App Router** application with a clear client/server split:

| Concern | Approach |
| --- | --- |
| UI | React Client Components (dashboard, Tiptap editor, modals, comments sidebar) |
| Data / mutations | **Route Handlers** under `src/app/api/**` (REST-style JSON APIs) |
| Persistence | **Prisma ORM** → **Neon Postgres** |
| Auth (mock) | `UserContext` + `x-user-id` header on every API request |
| Permissions | Pure helpers in `src/lib/permissions.ts`, reused by API routes and Vitest |
| Feedback | Toast + share-notification contexts (client-side, no third-party toast lib) |

There is no separate backend service. The Next.js server hosts both the UI and API surface. Prisma Client is instantiated as a singleton (`src/lib/prisma.ts`) suitable for local and serverless Node runtimes.

### Request flow (typical)

1. Active user is selected in the navbar (`UserContext`).
2. Client calls `/api/documents…` via `apiFetch`, attaching `x-user-id`.
3. Route handler resolves the user, loads the document, and runs **role resolution**.
4. Allowed mutations update Postgres through Prisma; UI reflects Saved / shared / commented state.

### Testing architecture

Permission and parsing logic that must stay deterministic lives in **pure modules**:

- `resolveDocumentRole` / `canEdit` / `canShare` — no DB, no Next.js runtime
- `plainTextToHtml` / `markdownToHtml` / `parseUploadedFile` — filesystem-free unit tests with `File`

`getDocumentAccess` in `auth.ts` loads from Prisma, then delegates role decisions to the same pure helpers the tests cover.

## Design choice: simulated user switcher (not OAuth)

Full OAuth / session cookies / NextAuth would have consumed a large share of a **~4-hour** build window without proving document, sharing, or parsing quality.

Instead:

- Three seeded users (Alice, Bob, Charlie)
- Instant navbar switcher persisted in `localStorage`
- Explicit `x-user-id` so every permission path is easy to exercise manually and in demos

This keeps the assessment focused on **documents, file ingestion, roles, comments, and UX polish**—the product surface under evaluation—while remaining honest that production auth would replace the switcher.

## Sharing model

Roles are resolved in order:

1. If `userId === document.ownerId` → **`owner`**
2. Else if a `DocumentShare` row exists → that row’s **`editor`** or **`viewer`**
3. Else → **no access** (`null`; API returns 404-style denial)

| Capability | Owner | Editor | Viewer | Unrelated |
| --- | --- | --- | --- | --- |
| Read document | ✓ | ✓ | ✓ | ✗ |
| Edit title / content | ✓ | ✓ | ✗ (read-only Tiptap) | ✗ |
| Delete document | ✓ | ✗ | ✗ | ✗ |
| Grant / revoke shares | ✓ | ✗ | ✗ | ✗ |
| Comment | ✓ | ✓ | ✓ | ✗ |

`DocumentShare` enforces uniqueness on `(documentId, userId)`. Share grants within the last five minutes can surface a one-time toast on the dashboard (deduped in `localStorage` per user + share id).

## Comments

`Comment` rows belong to a document and a user (`text`, `createdAt`). Any principal with document access may list and create comments via `/api/documents/[id]/comments`. The editor exposes a toggleable right-hand sidebar; print CSS hides chrome so exports stay clean.

## File ingest & export

- **Upload** (dashboard / editor): multipart POST to `/api/documents`; server parses `.txt` / `.md` / `.docx` and creates an owned document.
- **Export**: client-side HTML → Markdown download; Print / PDF uses `window.print()` with `@media print` rules hiding navbar, toolbars, and side panels.

## Tradeoffs & intentional deprioritizations

| Chosen | Deferred / deprioritized | Why |
| --- | --- | --- |
| Debounced auto-save + explicit Saved / Saving UI | Operational transform / CRDT real-time sync (Yjs, Liveblocks, WebSockets) | Reliability in a short build + simple deploy; sync is a multi-day subsystem |
| Document-level comments | Inline anchored comments / selection ranges | Delivers collaboration feedback without ProseMirror plugin complexity |
| Mock user switcher | Production OAuth / org RBAC | Timebox focus on core doc product |
| Route Handlers | Heavy Server Actions surface | Clear REST boundaries for permissions + easy curl/manual verification |
| Prisma 5 + Neon URL in schema | Prisma 7+ driver-adapter-only setup | Stable tooling that matched the Neon connection string workflow |
| Vitest on pure helpers | Full E2E Playwright suite | High signal on sharing/parser correctness without CI browser overhead |

Overall priority: a **deployable, reviewable** editor with solid sharing, uploads, saves, comments, and tests—not an incomplete real-time collaboration platform.
