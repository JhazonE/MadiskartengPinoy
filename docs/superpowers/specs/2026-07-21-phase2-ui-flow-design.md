# Madiskarteng Pinoy — Phase 2: Visual Redesign + Flow Gaps Design Spec

**Date:** 2026-07-21
**Status:** Approved — Phase 2 in scope
**Depends on:** Phase 1 web UI, verified complete (45/45 tests, clean production
build, 22/22 end-to-end smoke checks) — see
`docs/superpowers/plans/2026-07-07-web-ui.md`.

## 1. Summary

Phase 1 delivered a working product: public directory, worker portal, admin
review queue. It looks like an unstyled scaffold and the browse journey dead-ends
at a card. Phase 2 does two things at once — rebuild the design system into
something distinctive and trust-forward, and close the flow gaps that make the
app feel unfinished. Visual foundation lands first so every new surface is born
in the new style.

The work needs **no Prisma migration, no new roles, and no auth changes**. All
three backend additions are read-only queries over the existing schema.

## 2. Goals & Non-Goals

**Goals**
- A design system with real character: expanded tokens, deliberate type scale,
  and the primitives later surfaces need (avatar, skeleton, progress, stat,
  alert, section header).
- A public worker detail page so a directory card leads somewhere, with
  contact info and credential provenance.
- Close four flow gaps: admin queue context, real skill-taxonomy filtering,
  worker onboarding/completeness, and loading/error states.

**Non-Goals (deferred, unchanged from Phase 1 unless noted)**
- **HIRER role and gated contact** — considered and explicitly rejected for this
  phase. Contact is public; no new role, no migration, no privacy machinery.
- In-app messaging between hirers and workers.
- Real certificate file upload + storage (credentials still take `fileUrl` /
  `certNumber` strings).
- Admin skill-taxonomy management UI.
- Internationalization / Filipino toggle (English only).
- Playwright browser E2E (RTL component tests + the smoke script instead).
- Ratings, quizzes, job posting.

## 3. Design Direction

**Distinctive Filipino trust.** Keep the validated blue / amber / green bones;
add the character the scaffold lacks. Trust is the product, so credential
provenance ("TESDA · verified Jul 2026") is treated as first-class content
rather than a status chip.

### 3.1 Tokens (`app/globals.css`)

Expand from four flat colors to scales, plus semantic and elevation tokens:

- **Brand blue:** `--color-brand-50/100/600/700/900` — surfaces through to deep
  headings.
- **Accent amber:** `--color-accent` (+ hover) — primary CTAs only, kept scarce
  so it stays meaningful.
- **Verified green:** `--color-verified` (+ tint) — reserved exclusively for
  verification. Never used decoratively.
- **Semantic:** `--color-surface`, `--color-surface-muted`, `--color-border`,
  `--color-text`, `--color-text-muted`.
- **Elevation & shape:** a radius scale and a two-step shadow scale so cards
  stop being uniformly flat.

Light theme remains the baseline; no dark mode this phase.

### 3.2 Typography

Inter (already wired via `next/font`) with a deliberate scale: display (hero),
h1/h2/h3, body, and a small uppercase-tracked `label` style for metadata lines
such as credential provenance. Headings tighten leading; body stays comfortable.

### 3.3 Primitives

**New** in `components/ui/`:

| Component | Contract |
|---|---|
| `Avatar` | `{ name, size? }` — initials from the first two name words, deterministic tint derived from the name so a worker's color is stable across surfaces. |
| `Skeleton` | `{ className }` — content-shaped pulse block. |
| `Progress` | `{ value, label? }` — percentage bar, **clamped to 0–100**. |
| `Stat` | `{ value, label }` — hero trust figures. |
| `Alert` | `{ variant: "error" \| "info" \| "success", children }` — `role="alert"` for error. |
| `SectionHeader` | `{ title, action? }` — consistent section titling. |

**Revised:** `Badge` gains `size` and an optional icon slot (prominent on cards,
compact in lists); `Card` gains `interactive` (hover lift, for clickable worker
cards); `Button` gains `ghost` and `sm` variants plus a `loading` state.

All primitives stay presentational — no data fetching, no router access — so
they remain independently testable.

## 4. Surfaces

### 4.1 Home `/` (public)

**Hero.** Brand-gradient band with a trust eyebrow, a two-line display headline,
a prominent search field bound to the `q` filter, and three `Stat` tiles fed by
`GET /api/directory/stats`.

**Filter bar.** Replaces four identical unlabeled inputs with a labelled,
grouped row: name search; a **real category `<select>`** whose options are the
deduplicated `category` values from `GET /api/skills`; region; city; and
"Verified only" as a visible toggle chip. Collapses behind a "Filters"
disclosure on mobile. This removes the current failure where a typo in the
free-text category box silently returns zero results.

**Worker cards.** Clickable (`interactive` Card linking to `/worker/[id]`),
showing avatar, name, a prominent verified check when applicable, a single
`category · location` metadata line, and **the first three** verified-skill
badges in the order the API returns them, with a `+N more` overflow chip for the
remainder.

**States.** Six-card skeleton grid while loading; an `Alert` on fetch failure;
empty state gains a "clear filters" action.

> **Bug fixed here:** `DirectoryView` currently `.catch(() => setResults([]))`,
> rendering "No workers found" when the request actually failed. Error and
> empty become distinct states.

### 4.2 Worker detail `/worker/[id]` (public, NEW)

Header band: large avatar, name, verified status, `category · location`.
Sections: **About** (bio), **Verified skills** (each with provenance — e.g.
`TESDA · verified Jul 2026` — derived from credential type and `verifiedAt`),
and **Contact** (phone with a `tel:` action; public).

Only **VERIFIED** skills appear publicly. Pending and rejected credentials are
never exposed, keeping the page a pure trust surface. Unknown or malformed ids
render a not-found state.

### 4.3 Worker dashboard `/dashboard` (guard: WORKER)

- **Completeness meter** — `Progress` over seven equally-weighted signals: the
  six profile fields (`fullName`, `phone`, `region`, `city`, `bio`,
  `primarySkillCategory`) each counted complete when non-empty after trimming,
  plus "has at least one skill". Score is `round(complete / 7 * 100)`. The first
  incomplete signal in that listed order surfaces as a single next-action
  button, so a worker with no skills is pushed to add one only once the profile
  fields are filled.
- **Onboarding** — a worker with zero skills sees an "Add your first skill to
  get verified" card instead of an empty list.
- **Profile form** — reorganised into labelled sections rather than one flat
  stack, and shows a success confirmation on save (currently silent).

### 4.4 Admin queue `/admin` (guard: ADMIN)

Rows become judgeable cards: worker avatar, name, location; skill name and
category; credential type with cert number (or a link for `fileUrl`); and
relative submit time. Approve/reject behavior is unchanged, including the
reject note prompt and the existing `ALREADY_REVIEWED` guard.

## 5. Backend Additions

Three read-only additions in `packages/core` + thin route handlers. **No schema
change.**

1. **`listPendingCredentials()` (modify)** — include the worker's
   `fullName`/`city`/`region` and the skill's `name`/`category`. Response gains
   fields; existing keys keep their shape, so the current admin UI contract is
   not broken.
2. **`getWorkerById(id)` (new)** → `GET /api/directory/[id]` (public) — profile
   plus verified skills with credential `type` and `verifiedAt`. Returns `null`
   → `404` for unknown ids.
3. **`getDirectoryStats()` (new)** → `GET /api/directory/stats` (public) —
   `{ workers, verified, categories }` for the hero tiles.

Route placement note: `/api/directory/stats` and `/api/directory/[id]` are
siblings under the existing `/api/directory` route; Next resolves the static
`stats` segment ahead of the dynamic `[id]`, so no collision.

## 6. Data Flow & Auth

Unchanged from Phase 1. JWT bearer in `localStorage`, `AuthProvider` context,
`RouteGuard` on `/dashboard` and `/admin`. All three new endpoints are public
and unauthenticated, consistent with `GET /api/directory` and `GET /api/skills`.

## 7. Error Handling

- Client validation stays Zod-via-react-hook-form against `@mp/shared` schemas —
  no field rules redefined in the UI.
- Fetch failures render an `Alert`, distinct from empty results, on every data
  view (directory, detail, dashboard, admin).
- `404` on a worker detail id renders a not-found state, not an error banner.
- The `401` → clear session → redirect behavior is unchanged.

## 8. Testing Strategy

TDD per task, matching Phase 1. **The existing 45 tests must stay green.**

- **Core:** `getWorkerById` (verified-only skill filtering, unknown id → null),
  `getDirectoryStats` (counts), enriched `listPendingCredentials` (joined
  worker + skill fields).
- **Web (RTL, jsdom):** Avatar initials and Progress clamping; category dropdown
  populated from the skills catalog and applied to the query; skeleton shown
  while loading and error `Alert` on rejection (distinct from empty); detail
  page rendering verified skills with provenance and hiding pending ones;
  completeness meter scoring; enriched admin row showing worker and skill.
- **Smoke:** `packages/core/scripts/smoke.mjs` extends to assert the two new
  public endpoints and the enriched queue payload.

## 9. Implementation Sequencing

Design system first, then features — chosen over feature-by-feature because the
detail page, admin queue, and completeness meter all depend on primitives that
do not exist yet. Building them once, first, avoids guaranteed retrofitting.

1. Design system foundation (tokens, type scale, new + revised primitives).
2. Backend additions with core tests.
3. Home redesign (hero, filter bar, cards, states).
4. Worker detail page.
5. Dashboard onboarding + completeness.
6. Admin queue context.
7. Full-suite verification + smoke extension.

## 10. Open Assumptions

- Contact is public. If worker-privacy concerns surface later, gating it behind
  a HIRER role is a clean follow-on phase — the detail page is the natural seam.
- Hero stats are unbounded counts; at real scale they may need caching, which is
  out of scope here.
- Deterministic avatar tints are derived from names, so two workers may share a
  color. Acceptable — the avatar is decorative, never an identifier.
