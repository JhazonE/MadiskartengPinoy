# Madiskarteng Pinoy — Skilled Worker Platform (Design Spec)

**Date:** 2026-07-06
**Status:** Approved — Phase 1 in scope

## 1. Summary

A job/skill marketplace for Filipino skilled workers (mason, electrician,
plumber, tutor, automotive, IT, etc.), similar in browsing experience to
Indeed but centered on **verified skills**. Workers register, build a
profile, and get their skills verified. Admins review and approve
verifications. The public can browse a searchable directory of workers with
a trusted "verified" badge.

Delivered as a **web app** (Next.js) and an **Android app** (Expo / React
Native) sharing a single backend and shared TypeScript types via a monorepo.

## 2. Goals & Non-Goals

**Goals (Phase 1)**
- Worker self-registration and authentication
- Worker profile management
- Skill verification v1: certificate upload + TESDA NC number → admin review
- Admin dashboard to review/approve/reject verifications
- Verified badge on profiles
- Public, searchable/filterable worker directory (by skill + location)

**Non-Goals (Phase 1 — deferred)**
- Phase 2: automated skill tests/quizzes; peer/employer ratings
- Phase 3: employer accounts, job posting, applications, messaging
- Payments, in-app chat, notifications
- iOS app

## 3. Users & Roles

- **WORKER** — registers, manages profile, submits skills + credentials for
  verification.
- **ADMIN** — reviews credential submissions, approves/rejects, manages skill
  taxonomy.
- **Public / unauthenticated** — can browse the verified worker directory.

## 4. Architecture

Monorepo layout:

```
madiskarteng-pinoy/
├── apps/
│   ├── web/          → Next.js (worker portal + admin dashboard)
│   └── mobile/       → Expo / React Native (Android app for workers)
├── packages/
│   ├── api/          → shared API client + Zod validation types
│   └── db/           → Prisma schema + migrations (PostgreSQL)
└── server/           → Backend API (Next.js API routes / tRPC)
```

- **Backend:** single API consumed by both web and mobile. This is the whole
  point of the monorepo — one source of truth for business logic and types.
- **Database:** local PostgreSQL (dev) via Prisma ORM. Cloud-swappable later.
- **Auth:** email + password with hashed passwords (bcrypt/argon2) and JWT
  sessions. Role-based access control (`WORKER`, `ADMIN`).
- **File storage:** certificate files stored on local disk in dev, behind a
  storage interface so it can be swapped for S3/Supabase in production.

## 5. Data Model (Phase 1 core)

- **User** — id, email (unique), passwordHash, role (`WORKER`|`ADMIN`),
  createdAt, updatedAt
- **WorkerProfile** — id, userId (FK, 1:1), fullName, phone, region, city,
  bio, primarySkillCategory, createdAt, updatedAt
- **Skill** — id, name, category (Masonry, Electrical, Plumbing, Automotive,
  IT, Tutoring, …)
- **WorkerSkill** — id, workerProfileId (FK), skillId (FK),
  verificationStatus (`PENDING`|`VERIFIED`|`REJECTED`), verifiedAt
- **Credential** — id, workerSkillId (FK), type (`TESDA_NC`|`CERTIFICATE`|
  `DIPLOMA`), fileUrl (nullable), certNumber (nullable), reviewedByAdminId
  (nullable FK → User), reviewNote (nullable), submittedAt, reviewedAt

Constraints:
- A `WorkerSkill` is `VERIFIED` only when an admin approves at least one of its
  credentials.
- `Credential.certNumber` required when `type = TESDA_NC`; `fileUrl` required
  when `type = CERTIFICATE`/`DIPLOMA`.

## 6. Key Flows

**Registration & profile**
1. Worker registers (email + password) → `User(role=WORKER)` created.
2. Worker completes `WorkerProfile`.
3. Worker adds skills; for each, submits a `Credential` (upload file and/or
   TESDA NC number).

**Verification**
```
Worker submits Credential → status PENDING (WorkerSkill = PENDING)
   → Admin dashboard review queue
   → Admin approves → WorkerSkill = VERIFIED (✓ badge, verifiedAt set)
   → Admin rejects  → WorkerSkill = REJECTED + reviewNote
                      (worker may resubmit a new Credential)
```

**Directory / browse (Indeed-like)**
- Public list of workers filtered by skill category, verification status, and
  location (region/city), with search. Verified badge shown prominently.

## 7. Error Handling

- Validation at API boundary with Zod (shared package); typed error responses.
- Auth failures → 401; role violations → 403.
- File upload: enforce type (pdf/jpg/png) and size limits; reject otherwise.
- Verification state transitions guarded server-side (e.g. cannot approve an
  already-rejected credential without resubmission).

## 8. Testing Strategy

- **Unit:** verification status-transition logic; auth (hashing, JWT); Zod
  schema validation.
- **Integration (API):** register → complete profile → add skill → upload
  credential → admin approve → profile shows VERIFIED.
- **RBAC:** worker cannot hit admin endpoints; admin review actions gated.
- TDD applied where it fits (verification logic, auth).

## 9. Phasing

- **Phase 1 (now):** auth, profiles, verification v1 (cert upload + TESDA# +
  admin review), verified badge, public directory.
- **Phase 2:** skill tests/quizzes with auto-badge; peer/employer ratings.
- **Phase 3:** employer accounts, job posting, applications, messaging.

## 10. Open Questions / Assumptions

- TESDA NC validation in Phase 1 is **manual** (admin visually checks number +
  uploaded cert); no external TESDA API integration assumed.
- Single backend implemented as Next.js API routes initially; can extract to a
  standalone service if needed.
- Android only for mobile in Phase 1 (Expo makes iOS trivial to add later).
