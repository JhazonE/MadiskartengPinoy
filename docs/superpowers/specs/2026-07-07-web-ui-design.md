# Madiskarteng Pinoy — Web UI (Phase 1) Design Spec

**Date:** 2026-07-07
**Status:** Approved — Phase 1 web UI in scope
**Depends on:** the backend foundation (auth, profile, skills, verification, directory
APIs) already implemented in `packages/core` + `apps/web/src/app/api/**`.

## 1. Summary

Build the full Phase 1 web UI for Madiskarteng Pinoy on top of the existing
JWT-bearer HTTP API: a public verified-worker directory (Indeed-style browse),
a worker portal (register/login, profile, add-skill-with-credential), and an
admin dashboard (verification review queue). English UI, trust-forward &
clean visual direction. Client-side SPA-style rendering inside Next 16 (App
Router), reusing the shared Zod schemas for form validation.

## 2. Goals & Non-Goals

**Goals**
- Public directory: search by name + filter by skill category, region, city,
  and "verified only"; worker cards with prominent verified badges.
- Worker: self-register, log in, view/edit profile, add a skill and submit a
  credential (TESDA cert number or a certificate file URL), see per-skill
  verification status.
- Admin: review queue of pending credentials; approve/reject with a note.
- Reuse `@mp/shared` Zod schemas as the single source of truth for form
  validation.

**Non-Goals (deferred)**
- Public individual worker-detail page (needs a new public endpoint) — cards
  carry enough detail for Phase 1.
- Real certificate file **upload** + storage backend (credentials accept a
  `fileUrl` string or `certNumber` for now).
- Admin skill-taxonomy management UI (skills are seeded via a script).
- Internationalization / Filipino toggle (English only).
- Playwright browser E2E (RTL component/integration tests instead).
- Ratings, quizzes, employer/job posting, messaging (later phases).

## 3. Users & Surfaces

- **Public / unauthenticated** — home + directory browse.
- **WORKER** — dashboard (profile + skills), add-skill flow.
- **ADMIN** — review queue.

## 4. Architecture

**Approach A — client-side SPA-style inside Next 16.**

- **Public directory** renders as a server component where practical (SEO,
  no auth); interactive filter controls are client components that call the
  public `GET /api/directory`.
- **Authenticated pages** (worker/admin) are client components. The JWT is
  stored in `localStorage` and attached as `Authorization: Bearer <token>`.
- **Auth state** via a React context (`lib/auth-context.tsx`) exposing
  `useAuth()` with `{ token, userId, role, login(), logout() }`, hydrated from
  `localStorage` on mount.
- **Route guards**: worker pages require role `WORKER`, admin pages require
  `ADMIN`; otherwise redirect to `/login` (or home). A `401` from any API call
  clears the session and redirects to `/login`.

**Tech stack**
- Next 16 (App Router), React 19, TypeScript strict.
- Tailwind CSS v4 for styling.
- `react-hook-form` + `@hookform/resolvers/zod` for forms, using the schemas
  exported from `@mp/shared`.
- A typed fetch wrapper `lib/api-client.ts` (attaches bearer, parses JSON,
  throws typed errors on non-2xx).

**File structure (apps/web/src)**
```
app/
  layout.tsx                 # root layout: nav bar, AuthProvider, font, base styles
  page.tsx                   # home = hero + directory
  login/page.tsx
  register/page.tsx
  dashboard/page.tsx         # worker profile + skills (guarded: WORKER)
  admin/page.tsx             # review queue (guarded: ADMIN)
  api/**                     # existing route handlers (+ new skills catalog route)
components/
  nav-bar.tsx
  directory/                 # search bar, filters, worker card, results grid
  worker/                    # profile form, skill list, add-skill modal
  admin/                     # review queue table, review action
  ui/                        # button, input, select, badge, card, spinner, empty-state
lib/
  api-client.ts
  auth-context.tsx
  route-guard.tsx            # client component wrapper enforcing a required role
  http.ts                    # (existing server-side helpers)
```

## 5. Backend additions (small)

1. **`GET /api/skills` (public)** — returns the seedable skill taxonomy as
   `{ id, name, category }[]`, ordered by category then name. Backed by a new
   `listSkills()` in `packages/core` (or a thin Prisma query) so the add-skill
   picker has real `skillId`s. No auth.
2. **Seed script** — `packages/db` gains a seed (wired as a `db:seed` script,
   Prisma 7 style) inserting a starter skill taxonomy:
   Masonry, Electrical, Plumbing, Carpentry, Welding, Automotive, HVAC/
   Refrigeration, IT/Computer, Tutoring, Housekeeping (each with a realistic
   skill name, e.g. "Electrical Installation and Maintenance NC II").
   Idempotent (`upsert` on the unique `name`).

## 6. Pages & Flows

**Home `/` (public)**
- Hero (headline + subhead + search box).
- Filter bar: text search (`q`), skill-category select, region + city inputs,
  "Verified only" toggle → drives `GET /api/directory?...`.
- Results: responsive grid of **worker cards** — full name, location
  (city, region), primary skill category, and verified-skill badges. Empty
  state when no matches; loading state while fetching.

**Register `/register`**
- Fields: full name, email, password (`registerSchema`). On success: store
  session, redirect to `/dashboard`.

**Login `/login`**
- Email + password (`loginSchema`). On success: store session; redirect by
  role (WORKER → `/dashboard`, ADMIN → `/admin`).

**Worker dashboard `/dashboard` (guard: WORKER)**
- Profile card with inline edit form (`profileSchema`: fullName, phone, region,
  city, bio, primarySkillCategory) → `PUT /api/profile`.
- Skills list from `GET /api/profile` (includes skills + status): each row
  shows skill name + a status chip (PENDING / VERIFIED / REJECTED).
- "Add skill" opens a modal: select skill (`GET /api/skills`), pick credential
  type, then `certNumber` (required for TESDA_NC) or `fileUrl` (required for
  CERTIFICATE/DIPLOMA), validated by `addSkillSchema` → `POST /api/skills`.
  On success the list refreshes.

**Admin dashboard `/admin` (guard: ADMIN)**
- Table/list of pending credentials from `GET /api/admin/verifications`
  (credential id, type, certNumber/fileUrl, submittedAt).
- Each row: **Approve** / **Reject** (reject prompts for an optional note),
  posting `reviewSchema` to `POST /api/admin/verifications/[id]`. Row leaves
  the queue on success; empty state when the queue is clear.

**Nav bar**
- Logo/brand → home; "Browse workers" link.
- Logged out: Login, Register.
- WORKER: Dashboard, Logout.
- ADMIN: Admin, Logout.

## 7. Design System (trust-forward & clean)

- **Palette:** primary blue (trust/credibility), neutral gray scale, one warm
  Filipino accent (amber/gold) for primary CTAs; verified badge in green with a
  check icon, made prominent. Light theme is the baseline.
- **Typography:** a clean sans via `next/font` (e.g. Inter), clear type scale,
  strong heading/body hierarchy.
- **Layout:** spacious cards, rounded corners, subtle borders/shadows,
  **mobile-first** responsive (single-column on phones, grid on wider screens).
- **Components** live in `components/ui/` (button, input, select, badge, card,
  spinner, empty-state) so pages compose consistent primitives.

## 8. Data Flow & Auth

- `useAuth().login(session)` persists `{ token, userId, role }` to
  `localStorage` and updates context; `logout()` clears both.
- `api-client` reads the token from the auth store for each request, sets the
  bearer header, and on `401` calls `logout()` + redirects to `/login`.
- Public directory calls need no token.
- Guards (`route-guard.tsx`) render children only when the required role is
  present; otherwise redirect. Server components that need no auth (directory)
  fetch directly.

## 9. Error Handling

- **Client validation:** Zod via react-hook-form → inline field errors before
  submit.
- **API errors:** the client throws a typed error carrying the API's
  `{ error }` message + status; forms surface it inline (e.g. `EMAIL_TAKEN` →
  "That email is already registered"; `INVALID_CREDENTIALS` → "Wrong email or
  password"). A small toast/banner for non-field errors.
- **States:** every data view has explicit loading, empty, and error states.

## 10. Testing Strategy

- **Vitest + React Testing Library** for critical UI behavior, mocking the
  `api-client`:
  - Login/register form validation + submit + error surfacing.
  - Directory: renders cards from a mocked response; filters build the correct
    query.
  - Add-skill modal: `addSkillSchema` refine enforced (TESDA needs certNumber;
    CERTIFICATE needs fileUrl).
  - Route guard: redirects when role missing/mismatched.
- **Backend:** the new `GET /api/skills` route + `listSkills()` get unit/route
  coverage consistent with the existing core/e2e tests; the seed script is
  verified idempotent.
- Existing backend API/e2e tests remain green.

## 11. Open Assumptions

- One backend, consumed via `Authorization: Bearer` (already built). No cookie
  session in Phase 1.
- Admin accounts are created out-of-band (e.g. seed/DB), not via the public
  register form (which always creates WORKER) — consistent with the backend.
- The directory card is the public detail surface for Phase 1; a dedicated
  public profile page is a later addition.
