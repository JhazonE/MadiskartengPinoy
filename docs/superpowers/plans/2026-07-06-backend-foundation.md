# Backend Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the monorepo, PostgreSQL data layer, and the domain + HTTP API (auth, worker profiles, skill verification, admin review, public directory) that both the web and Android apps will consume.

**Architecture:** pnpm-workspace monorepo. Pure domain logic lives in `packages/core` (framework-free, unit-tested against a real Postgres test DB via Prisma in `packages/db`). Thin Next.js App-Router route handlers in `apps/web` expose that logic over HTTP with Zod-validated request/response shapes shared from `packages/shared`. Auth is email+password (argon2 hash) with JWT bearer tokens and `WORKER`/`ADMIN` roles.

**Tech Stack:** TypeScript, pnpm workspaces, PostgreSQL, Prisma ORM, Next.js 15 (App Router), Zod, argon2, jsonwebtoken, Vitest.

## Global Constraints

- Node.js >= 20; pnpm >= 9.
- TypeScript strict mode everywhere (`"strict": true`).
- All domain logic (hashing, tokens, state transitions, queries) lives in `packages/core` and is unit-tested. Route handlers in `apps/web` are thin adapters only.
- All API request bodies validated with Zod schemas exported from `packages/shared`; both web and mobile import these.
- Roles are exactly `WORKER` and `ADMIN`. Verification status is exactly `PENDING`, `VERIFIED`, `REJECTED`. Credential type is exactly `TESDA_NC`, `CERTIFICATE`, `DIPLOMA`.
- Passwords hashed with argon2 (never stored plaintext). JWT secret from `JWT_SECRET` env var.
- Tests run against a dedicated Postgres database `madiskarteng_test` (env `DATABASE_URL` in `.env.test`), reset between test files.
- Conventional commits (`feat:`, `test:`, `chore:`).

---

## File Structure

```
madiskarteng-pinoy/
├── package.json                      # root, pnpm workspaces + scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .env                              # dev DATABASE_URL, JWT_SECRET
├── .env.test                         # test DATABASE_URL
├── packages/
│   ├── db/
│   │   ├── package.json
│   │   ├── prisma/schema.prisma      # data model + enums
│   │   └── src/index.ts              # exported PrismaClient singleton
│   ├── shared/
│   │   ├── package.json
│   │   └── src/index.ts              # Zod schemas + inferred types + enums
│   └── core/
│       ├── package.json
│       ├── vitest.config.ts
│       ├── src/
│       │   ├── password.ts           # hash/verify
│       │   ├── token.ts              # sign/verify JWT
│       │   ├── auth.service.ts       # register/login
│       │   ├── profile.service.ts    # upsert/get profile
│       │   ├── skill.service.ts      # add skill + submit credential
│       │   ├── verification.service.ts # admin approve/reject
│       │   └── directory.service.ts  # public search/filter
│       └── test/
│           ├── setup.ts              # test DB reset helper
│           └── *.test.ts
└── apps/
    └── web/
        ├── package.json
        ├── next.config.ts
        └── src/app/api/
            ├── auth/register/route.ts
            ├── auth/login/route.ts
            ├── profile/route.ts
            ├── skills/route.ts
            ├── admin/verifications/route.ts
            ├── admin/verifications/[id]/route.ts
            └── directory/route.ts
```

Web UI pages and the Expo mobile app are **out of scope for this plan** (Plans #2 and #3).

---

### Task 1: Monorepo scaffold

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.env`, `.env.test`

**Interfaces:**
- Produces: pnpm workspace with packages `@mp/db`, `@mp/shared`, `@mp/core` and app `@mp/web`; root scripts `pnpm test`, `pnpm db:migrate`.

- [ ] **Step 1: Create `pnpm-workspace.yaml`**

```yaml
packages:
  - "packages/*"
  - "apps/*"
```

- [ ] **Step 2: Create root `package.json`**

```json
{
  "name": "madiskarteng-pinoy",
  "private": true,
  "engines": { "node": ">=20", "pnpm": ">=9" },
  "scripts": {
    "test": "pnpm -r test",
    "db:migrate": "pnpm --filter @mp/db exec prisma migrate dev",
    "db:generate": "pnpm --filter @mp/db exec prisma generate"
  },
  "devDependencies": {
    "typescript": "^5.6.0"
  }
}
```

- [ ] **Step 3: Create `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "resolveJsonModule": true
  }
}
```

- [ ] **Step 4: Create `.env` and `.env.test`**

`.env`:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/madiskarteng_dev?schema=public"
JWT_SECRET="dev-secret-change-me"
```
`.env.test`:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/madiskarteng_test?schema=public"
JWT_SECRET="test-secret"
```

- [ ] **Step 5: Install pnpm and create the two Postgres databases**

Run:
```bash
pnpm install
psql -U postgres -c "CREATE DATABASE madiskarteng_dev;" || true
psql -U postgres -c "CREATE DATABASE madiskarteng_test;" || true
```
Expected: both databases exist (errors ignored if already present).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold pnpm monorepo"
```

---

### Task 2: Database package (`@mp/db`) — Prisma schema

**Files:**
- Create: `packages/db/package.json`, `packages/db/prisma/schema.prisma`, `packages/db/src/index.ts`

**Interfaces:**
- Produces: `prisma` client with models `User`, `WorkerProfile`, `Skill`, `WorkerSkill`, `Credential`; enums `Role`, `VerificationStatus`, `CredentialType`. Exported as `import { prisma } from "@mp/db"`.

- [ ] **Step 1: Create `packages/db/package.json`**

```json
{
  "name": "@mp/db",
  "version": "0.0.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": { "test": "echo no-tests" },
  "dependencies": { "@prisma/client": "^5.20.0" },
  "devDependencies": { "prisma": "^5.20.0" }
}
```

- [ ] **Step 2: Create `packages/db/prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role { WORKER ADMIN }
enum VerificationStatus { PENDING VERIFIED REJECTED }
enum CredentialType { TESDA_NC CERTIFICATE DIPLOMA }

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  role         Role     @default(WORKER)
  profile      WorkerProfile?
  reviewed     Credential[] @relation("reviewer")
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model WorkerProfile {
  id                  String   @id @default(cuid())
  userId              String   @unique
  user                User     @relation(fields: [userId], references: [id])
  fullName            String
  phone               String?
  region              String?
  city                String?
  bio                 String?
  primarySkillCategory String?
  skills              WorkerSkill[]
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
}

model Skill {
  id       String @id @default(cuid())
  name     String @unique
  category String
  workers  WorkerSkill[]
}

model WorkerSkill {
  id                 String   @id @default(cuid())
  workerProfileId    String
  workerProfile      WorkerProfile @relation(fields: [workerProfileId], references: [id])
  skillId            String
  skill              Skill    @relation(fields: [skillId], references: [id])
  verificationStatus VerificationStatus @default(PENDING)
  verifiedAt         DateTime?
  credentials        Credential[]
  @@unique([workerProfileId, skillId])
}

model Credential {
  id                String   @id @default(cuid())
  workerSkillId     String
  workerSkill       WorkerSkill @relation(fields: [workerSkillId], references: [id])
  type              CredentialType
  fileUrl           String?
  certNumber        String?
  reviewedByAdminId String?
  reviewedBy        User?    @relation("reviewer", fields: [reviewedByAdminId], references: [id])
  reviewNote        String?
  submittedAt       DateTime @default(now())
  reviewedAt        DateTime?
}
```

- [ ] **Step 3: Create `packages/db/src/index.ts`**

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export * from "@prisma/client";
```

- [ ] **Step 4: Run the initial migration and generate the client**

Run:
```bash
pnpm --filter @mp/db exec prisma migrate dev --name init
```
Expected: migration `init` applied to `madiskarteng_dev`; client generated with no errors.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Prisma schema and db package"
```

---

### Task 3: Shared Zod schemas (`@mp/shared`)

**Files:**
- Create: `packages/shared/package.json`, `packages/shared/src/index.ts`

**Interfaces:**
- Produces: `registerSchema`, `loginSchema`, `profileSchema`, `addSkillSchema`, `reviewSchema`, `directoryQuerySchema` (Zod), plus inferred types `RegisterInput`, `LoginInput`, `ProfileInput`, `AddSkillInput`, `ReviewInput`, `DirectoryQuery`, and const arrays `ROLES`, `VERIFICATION_STATUSES`, `CREDENTIAL_TYPES`.

- [ ] **Step 1: Create `packages/shared/package.json`**

```json
{
  "name": "@mp/shared",
  "version": "0.0.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": { "test": "echo no-tests" },
  "dependencies": { "zod": "^3.23.0" }
}
```

- [ ] **Step 2: Create `packages/shared/src/index.ts`**

```ts
import { z } from "zod";

export const ROLES = ["WORKER", "ADMIN"] as const;
export const VERIFICATION_STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;
export const CREDENTIAL_TYPES = ["TESDA_NC", "CERTIFICATE", "DIPLOMA"] as const;

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const profileSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  bio: z.string().optional(),
  primarySkillCategory: z.string().optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const addSkillSchema = z
  .object({
    skillId: z.string().min(1),
    credentialType: z.enum(CREDENTIAL_TYPES),
    fileUrl: z.string().url().optional(),
    certNumber: z.string().optional(),
  })
  .refine((v) => (v.credentialType === "TESDA_NC" ? !!v.certNumber : !!v.fileUrl), {
    message: "TESDA_NC requires certNumber; CERTIFICATE/DIPLOMA require fileUrl",
  });
export type AddSkillInput = z.infer<typeof addSkillSchema>;

export const reviewSchema = z.object({
  decision: z.enum(["VERIFIED", "REJECTED"]),
  reviewNote: z.string().optional(),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const directoryQuerySchema = z.object({
  q: z.string().optional(),
  skillCategory: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  verifiedOnly: z.coerce.boolean().optional(),
});
export type DirectoryQuery = z.infer<typeof directoryQuerySchema>;
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add shared Zod schemas and enums"
```

---

### Task 4: Core package setup + password hashing (TDD)

**Files:**
- Create: `packages/core/package.json`, `packages/core/vitest.config.ts`, `packages/core/test/setup.ts`, `packages/core/src/password.ts`, `packages/core/test/password.test.ts`

**Interfaces:**
- Produces: `hashPassword(plain: string): Promise<string>`, `verifyPassword(plain: string, hash: string): Promise<boolean>`. Also the shared test DB reset helper `resetDb(): Promise<void>`.

- [ ] **Step 1: Create `packages/core/package.json`**

```json
{
  "name": "@mp/core",
  "version": "0.0.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": { "test": "vitest run" },
  "dependencies": {
    "@mp/db": "workspace:*",
    "@mp/shared": "workspace:*",
    "argon2": "^0.41.0",
    "jsonwebtoken": "^9.0.2"
  },
  "devDependencies": {
    "@types/jsonwebtoken": "^9.0.0",
    "vitest": "^2.1.0",
    "dotenv": "^16.4.0"
  }
}
```

- [ ] **Step 2: Create `packages/core/vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import { config } from "dotenv";

config({ path: "../../.env.test" });

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    globals: true,
  },
});
```

- [ ] **Step 3: Create `packages/core/test/setup.ts`**

```ts
import { prisma } from "@mp/db";

export async function resetDb(): Promise<void> {
  await prisma.credential.deleteMany();
  await prisma.workerSkill.deleteMany();
  await prisma.workerProfile.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.user.deleteMany();
}
```

- [ ] **Step 4: Write the failing test `packages/core/test/password.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "../src/password";

describe("password", () => {
  it("hashes and verifies a correct password", async () => {
    const hash = await hashPassword("secret123");
    expect(hash).not.toBe("secret123");
    expect(await verifyPassword("secret123", hash)).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("secret123");
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
});
```

- [ ] **Step 5: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test password`
Expected: FAIL — cannot resolve `../src/password`.

- [ ] **Step 6: Implement `packages/core/src/password.ts`**

```ts
import argon2 from "argon2";

export function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return argon2.verify(hash, plain);
}
```

- [ ] **Step 7: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test password`
Expected: PASS (2 tests).

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add password hashing to core"
```

---

### Task 5: JWT token utility (TDD)

**Files:**
- Create: `packages/core/src/token.ts`, `packages/core/test/token.test.ts`

**Interfaces:**
- Consumes: `JWT_SECRET` env var.
- Produces: `signToken(payload: { userId: string; role: "WORKER" | "ADMIN" }): string`, `verifyToken(token: string): { userId: string; role: "WORKER" | "ADMIN" }` (throws on invalid).

- [ ] **Step 1: Write the failing test `packages/core/test/token.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { signToken, verifyToken } from "../src/token";

describe("token", () => {
  it("round-trips a payload", () => {
    const token = signToken({ userId: "u1", role: "ADMIN" });
    const decoded = verifyToken(token);
    expect(decoded.userId).toBe("u1");
    expect(decoded.role).toBe("ADMIN");
  });

  it("throws on a tampered token", () => {
    expect(() => verifyToken("not.a.token")).toThrow();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test token`
Expected: FAIL — cannot resolve `../src/token`.

- [ ] **Step 3: Implement `packages/core/src/token.ts`**

```ts
import jwt from "jsonwebtoken";

export interface TokenPayload {
  userId: string;
  role: "WORKER" | "ADMIN";
}

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET not set");
  return s;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, secret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, secret()) as jwt.JwtPayload;
  return { userId: decoded.userId as string, role: decoded.role as "WORKER" | "ADMIN" };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test token`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add JWT token utility to core"
```

---

### Task 6: Auth service — register/login (TDD)

**Files:**
- Create: `packages/core/src/auth.service.ts`, `packages/core/test/auth.service.test.ts`

**Interfaces:**
- Consumes: `hashPassword`, `verifyPassword`, `signToken`, `prisma`, `RegisterInput`, `LoginInput`.
- Produces:
  - `registerWorker(input: RegisterInput): Promise<{ token: string; userId: string }>` — creates `User(role=WORKER)` + `WorkerProfile`. Throws `Error("EMAIL_TAKEN")` on duplicate email.
  - `login(input: LoginInput): Promise<{ token: string; userId: string; role: "WORKER" | "ADMIN" }>` — throws `Error("INVALID_CREDENTIALS")`.

- [ ] **Step 1: Write the failing test `packages/core/test/auth.service.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { resetDb } from "./setup";
import { registerWorker, login } from "../src/auth.service";

beforeEach(resetDb);

describe("auth.service", () => {
  it("registers a worker and logs in", async () => {
    const reg = await registerWorker({ email: "juan@x.com", password: "secret123", fullName: "Juan Dela Cruz" });
    expect(reg.token).toBeTruthy();

    const res = await login({ email: "juan@x.com", password: "secret123" });
    expect(res.role).toBe("WORKER");
    expect(res.userId).toBe(reg.userId);
  });

  it("rejects duplicate email", async () => {
    await registerWorker({ email: "dup@x.com", password: "secret123", fullName: "A" });
    await expect(
      registerWorker({ email: "dup@x.com", password: "secret123", fullName: "B" })
    ).rejects.toThrow("EMAIL_TAKEN");
  });

  it("rejects wrong password", async () => {
    await registerWorker({ email: "juan@x.com", password: "secret123", fullName: "Juan" });
    await expect(login({ email: "juan@x.com", password: "nope" })).rejects.toThrow("INVALID_CREDENTIALS");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test auth.service`
Expected: FAIL — cannot resolve `../src/auth.service`.

- [ ] **Step 3: Implement `packages/core/src/auth.service.ts`**

```ts
import { prisma } from "@mp/db";
import type { RegisterInput, LoginInput } from "@mp/shared";
import { hashPassword, verifyPassword } from "./password";
import { signToken } from "./token";

export async function registerWorker(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new Error("EMAIL_TAKEN");

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      role: "WORKER",
      profile: { create: { fullName: input.fullName } },
    },
  });
  return { token: signToken({ userId: user.id, role: "WORKER" }), userId: user.id };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw new Error("INVALID_CREDENTIALS");
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw new Error("INVALID_CREDENTIALS");
  return { token: signToken({ userId: user.id, role: user.role }), userId: user.id, role: user.role };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test auth.service`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add auth service (register/login)"
```

---

### Task 7: Profile service (TDD)

**Files:**
- Create: `packages/core/src/profile.service.ts`, `packages/core/test/profile.service.test.ts`

**Interfaces:**
- Consumes: `prisma`, `ProfileInput`.
- Produces:
  - `updateProfile(userId: string, input: ProfileInput): Promise<WorkerProfile>` — updates the caller's profile.
  - `getProfileByUserId(userId: string): Promise<WorkerProfile & { skills: (WorkerSkill & { skill: Skill })[] } | null>`.

- [ ] **Step 1: Write the failing test `packages/core/test/profile.service.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { updateProfile, getProfileByUserId } from "../src/profile.service";

beforeEach(resetDb);

describe("profile.service", () => {
  it("updates and reads back the profile", async () => {
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
    await updateProfile(userId, { fullName: "Juan Dela Cruz", city: "Cebu City", region: "Central Visayas", primarySkillCategory: "Electrical" });

    const profile = await getProfileByUserId(userId);
    expect(profile?.city).toBe("Cebu City");
    expect(profile?.primarySkillCategory).toBe("Electrical");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test profile.service`
Expected: FAIL — cannot resolve `../src/profile.service`.

- [ ] **Step 3: Implement `packages/core/src/profile.service.ts`**

```ts
import { prisma } from "@mp/db";
import type { ProfileInput } from "@mp/shared";

export async function updateProfile(userId: string, input: ProfileInput) {
  return prisma.workerProfile.update({ where: { userId }, data: input });
}

export async function getProfileByUserId(userId: string) {
  return prisma.workerProfile.findUnique({
    where: { userId },
    include: { skills: { include: { skill: true } } },
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test profile.service`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add profile service"
```

---

### Task 8: Skill + credential submission service (TDD)

**Files:**
- Create: `packages/core/src/skill.service.ts`, `packages/core/test/skill.service.test.ts`

**Interfaces:**
- Consumes: `prisma`, `AddSkillInput`.
- Produces:
  - `addSkillWithCredential(userId: string, input: AddSkillInput): Promise<{ workerSkillId: string; credentialId: string }>` — finds/creates the `WorkerSkill` (status `PENDING`) for the caller's profile and attaches a `Credential`.

- [ ] **Step 1: Write the failing test `packages/core/test/skill.service.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";

beforeEach(resetDb);

async function seedSkill() {
  return prisma.skill.create({ data: { name: "Electrical Installation NC II", category: "Electrical" } });
}

describe("skill.service", () => {
  it("adds a skill with a TESDA credential in PENDING status", async () => {
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
    const skill = await seedSkill();

    const res = await addSkillWithCredential(userId, {
      skillId: skill.id,
      credentialType: "TESDA_NC",
      certNumber: "NC-12345",
    });

    const ws = await prisma.workerSkill.findUnique({ where: { id: res.workerSkillId } });
    expect(ws?.verificationStatus).toBe("PENDING");
    const cred = await prisma.credential.findUnique({ where: { id: res.credentialId } });
    expect(cred?.certNumber).toBe("NC-12345");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test skill.service`
Expected: FAIL — cannot resolve `../src/skill.service`.

- [ ] **Step 3: Implement `packages/core/src/skill.service.ts`**

```ts
import { prisma } from "@mp/db";
import type { AddSkillInput } from "@mp/shared";

export async function addSkillWithCredential(userId: string, input: AddSkillInput) {
  const profile = await prisma.workerProfile.findUnique({ where: { userId } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");

  const workerSkill = await prisma.workerSkill.upsert({
    where: { workerProfileId_skillId: { workerProfileId: profile.id, skillId: input.skillId } },
    update: { verificationStatus: "PENDING", verifiedAt: null },
    create: { workerProfileId: profile.id, skillId: input.skillId, verificationStatus: "PENDING" },
  });

  const credential = await prisma.credential.create({
    data: {
      workerSkillId: workerSkill.id,
      type: input.credentialType,
      fileUrl: input.fileUrl ?? null,
      certNumber: input.certNumber ?? null,
    },
  });

  return { workerSkillId: workerSkill.id, credentialId: credential.id };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test skill.service`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add skill + credential submission service"
```

---

### Task 9: Verification review service — admin approve/reject (TDD)

**Files:**
- Create: `packages/core/src/verification.service.ts`, `packages/core/test/verification.service.test.ts`

**Interfaces:**
- Consumes: `prisma`, `ReviewInput`.
- Produces:
  - `listPendingCredentials(): Promise<Credential[]>` — all credentials whose `WorkerSkill` is `PENDING`, newest first.
  - `reviewCredential(adminId: string, credentialId: string, input: ReviewInput): Promise<WorkerSkill>` — sets the parent `WorkerSkill` to `VERIFIED` (with `verifiedAt`) or `REJECTED`, stamps `reviewedByAdminId`/`reviewNote`/`reviewedAt`. Throws `Error("ALREADY_REVIEWED")` if the credential was already reviewed.

- [ ] **Step 1: Write the failing test `packages/core/test/verification.service.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";
import { listPendingCredentials, reviewCredential } from "../src/verification.service";

beforeEach(resetDb);

async function seed() {
  const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
  const admin = await prisma.user.create({ data: { email: "a@x.com", passwordHash: "x", role: "ADMIN" } });
  const skill = await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
  const { credentialId } = await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-9" });
  return { adminId: admin.id, credentialId };
}

describe("verification.service", () => {
  it("lists pending credentials", async () => {
    await seed();
    const pending = await listPendingCredentials();
    expect(pending).toHaveLength(1);
  });

  it("approves a credential -> VERIFIED with verifiedAt", async () => {
    const { adminId, credentialId } = await seed();
    const ws = await reviewCredential(adminId, credentialId, { decision: "VERIFIED" });
    expect(ws.verificationStatus).toBe("VERIFIED");
    expect(ws.verifiedAt).not.toBeNull();
  });

  it("rejects a credential -> REJECTED with note", async () => {
    const { adminId, credentialId } = await seed();
    const ws = await reviewCredential(adminId, credentialId, { decision: "REJECTED", reviewNote: "blurry scan" });
    expect(ws.verificationStatus).toBe("REJECTED");
  });

  it("cannot review the same credential twice", async () => {
    const { adminId, credentialId } = await seed();
    await reviewCredential(adminId, credentialId, { decision: "VERIFIED" });
    await expect(reviewCredential(adminId, credentialId, { decision: "REJECTED" })).rejects.toThrow("ALREADY_REVIEWED");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test verification.service`
Expected: FAIL — cannot resolve `../src/verification.service`.

- [ ] **Step 3: Implement `packages/core/src/verification.service.ts`**

```ts
import { prisma } from "@mp/db";
import type { ReviewInput } from "@mp/shared";

export async function listPendingCredentials() {
  return prisma.credential.findMany({
    where: { reviewedAt: null, workerSkill: { verificationStatus: "PENDING" } },
    orderBy: { submittedAt: "desc" },
  });
}

export async function reviewCredential(adminId: string, credentialId: string, input: ReviewInput) {
  const credential = await prisma.credential.findUnique({ where: { id: credentialId } });
  if (!credential) throw new Error("CREDENTIAL_NOT_FOUND");
  if (credential.reviewedAt) throw new Error("ALREADY_REVIEWED");

  await prisma.credential.update({
    where: { id: credentialId },
    data: { reviewedByAdminId: adminId, reviewNote: input.reviewNote ?? null, reviewedAt: new Date() },
  });

  return prisma.workerSkill.update({
    where: { id: credential.workerSkillId },
    data: {
      verificationStatus: input.decision,
      verifiedAt: input.decision === "VERIFIED" ? new Date() : null,
    },
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test verification.service`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add verification review service"
```

---

### Task 10: Directory search service (TDD)

**Files:**
- Create: `packages/core/src/directory.service.ts`, `packages/core/test/directory.service.test.ts`

**Interfaces:**
- Consumes: `prisma`, `DirectoryQuery`.
- Produces:
  - `searchWorkers(query: DirectoryQuery): Promise<Array<{ id: string; fullName: string; city: string | null; region: string | null; primarySkillCategory: string | null; verifiedSkills: string[] }>>` — filters by name (`q`), `skillCategory`, `region`, `city`; when `verifiedOnly` is true, returns only workers with at least one `VERIFIED` skill and lists only their verified skill names.

- [ ] **Step 1: Write the failing test `packages/core/test/directory.service.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";
import { reviewCredential } from "../src/verification.service";
import { updateProfile } from "../src/profile.service";
import { searchWorkers } from "../src/directory.service";

beforeEach(resetDb);

describe("directory.service", () => {
  it("returns verified workers filtered by category", async () => {
    const admin = await prisma.user.create({ data: { email: "a@x.com", passwordHash: "x", role: "ADMIN" } });
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
    await updateProfile(userId, { fullName: "Juan", city: "Cebu City", primarySkillCategory: "Electrical" });
    const skill = await prisma.skill.create({ data: { name: "Electrical NC II", category: "Electrical" } });
    const { credentialId } = await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-1" });
    await reviewCredential(admin.id, credentialId, { decision: "VERIFIED" });

    const results = await searchWorkers({ skillCategory: "Electrical", verifiedOnly: true });
    expect(results).toHaveLength(1);
    expect(results[0].verifiedSkills).toContain("Electrical NC II");
  });

  it("excludes workers with no verified skill when verifiedOnly", async () => {
    const { userId } = await registerWorker({ email: "p@x.com", password: "secret123", fullName: "Pedro" });
    await updateProfile(userId, { fullName: "Pedro", primarySkillCategory: "Plumbing" });
    const skill = await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
    await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-2" });

    const results = await searchWorkers({ verifiedOnly: true });
    expect(results).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @mp/core test directory.service`
Expected: FAIL — cannot resolve `../src/directory.service`.

- [ ] **Step 3: Implement `packages/core/src/directory.service.ts`**

```ts
import { prisma } from "@mp/db";
import type { DirectoryQuery } from "@mp/shared";

export async function searchWorkers(query: DirectoryQuery) {
  const profiles = await prisma.workerProfile.findMany({
    where: {
      fullName: query.q ? { contains: query.q, mode: "insensitive" } : undefined,
      region: query.region || undefined,
      city: query.city || undefined,
      primarySkillCategory: query.skillCategory || undefined,
      ...(query.verifiedOnly
        ? { skills: { some: { verificationStatus: "VERIFIED" } } }
        : {}),
    },
    include: { skills: { include: { skill: true } } },
  });

  return profiles.map((p) => ({
    id: p.id,
    fullName: p.fullName,
    city: p.city,
    region: p.region,
    primarySkillCategory: p.primarySkillCategory,
    verifiedSkills: p.skills
      .filter((s) => s.verificationStatus === "VERIFIED")
      .map((s) => s.skill.name),
  }));
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @mp/core test directory.service`
Expected: PASS (2 tests).

- [ ] **Step 5: Export the core public API — create `packages/core/src/index.ts`**

```ts
export * from "./password";
export * from "./token";
export * from "./auth.service";
export * from "./profile.service";
export * from "./skill.service";
export * from "./verification.service";
export * from "./directory.service";
```

- [ ] **Step 6: Run the full core suite**

Run: `pnpm --filter @mp/core test`
Expected: PASS — all suites green (password, token, auth, profile, skill, verification, directory).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add directory search service and core barrel export"
```

---

### Task 11: Web app scaffold + auth route handler helper

**Files:**
- Create: `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/tsconfig.json`, `apps/web/src/lib/http.ts`, `apps/web/src/app/api/auth/register/route.ts`, `apps/web/src/app/api/auth/login/route.ts`

**Interfaces:**
- Consumes: `@mp/core` (`registerWorker`, `login`, `verifyToken`), `@mp/shared` (`registerSchema`, `loginSchema`).
- Produces: HTTP `POST /api/auth/register` and `POST /api/auth/login` returning `{ token, userId, role? }`; helper `requireAuth(req): TokenPayload` and `requireAdmin(req): TokenPayload` in `apps/web/src/lib/http.ts`; helper `json(data, status)` and `errorResponse(e)`.

- [ ] **Step 1: Create `apps/web/package.json`**

```json
{
  "name": "@mp/web",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "test": "echo no-tests"
  },
  "dependencies": {
    "@mp/core": "workspace:*",
    "@mp/shared": "workspace:*",
    "@mp/db": "workspace:*",
    "next": "^15.0.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "typescript": "^5.6.0"
  }
}
```

- [ ] **Step 2: Create `apps/web/next.config.ts`**

```ts
import type { NextConfig } from "next";
const config: NextConfig = { transpilePackages: ["@mp/core", "@mp/shared", "@mp/db"] };
export default config;
```

- [ ] **Step 3: Create `apps/web/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["DOM", "ES2022"],
    "plugins": [{ "name": "next" }],
    "noEmit": true
  },
  "include": ["src", "next-env.d.ts"]
}
```

- [ ] **Step 4: Create the HTTP helpers `apps/web/src/lib/http.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { verifyToken, type TokenPayload } from "@mp/core";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(e: unknown) {
  const message = e instanceof Error ? e.message : "UNKNOWN";
  const status =
    message === "INVALID_CREDENTIALS" ? 401 :
    message === "FORBIDDEN" ? 403 :
    message === "EMAIL_TAKEN" ? 409 :
    message.endsWith("_NOT_FOUND") ? 404 : 400;
  return json({ error: message }, status);
}

export function requireAuth(req: NextRequest): TokenPayload {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new Error("INVALID_CREDENTIALS");
  return verifyToken(token);
}

export function requireAdmin(req: NextRequest): TokenPayload {
  const payload = requireAuth(req);
  if (payload.role !== "ADMIN") throw new Error("FORBIDDEN");
  return payload;
}
```

- [ ] **Step 5: Create `apps/web/src/app/api/auth/register/route.ts`**

```ts
import { NextRequest } from "next/server";
import { registerSchema } from "@mp/shared";
import { registerWorker } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const body = registerSchema.parse(await req.json());
    return json(await registerWorker(body), 201);
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 6: Create `apps/web/src/app/api/auth/login/route.ts`**

```ts
import { NextRequest } from "next/server";
import { loginSchema } from "@mp/shared";
import { login } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const body = loginSchema.parse(await req.json());
    return json(await login(body));
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 7: Add the `@/` path alias to `apps/web/tsconfig.json`**

Add under `compilerOptions`:
```json
"baseUrl": "src",
"paths": { "@/*": ["*"] }
```

- [ ] **Step 8: Verify the app builds**

Run: `pnpm --filter @mp/web build`
Expected: build succeeds; routes `/api/auth/register` and `/api/auth/login` listed.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: scaffold web app with auth API routes"
```

---

### Task 12: Worker route handlers — profile + skills

**Files:**
- Create: `apps/web/src/app/api/profile/route.ts`, `apps/web/src/app/api/skills/route.ts`

**Interfaces:**
- Consumes: `requireAuth`, `@mp/core` (`updateProfile`, `getProfileByUserId`, `addSkillWithCredential`), `@mp/shared` (`profileSchema`, `addSkillSchema`).
- Produces: `GET /api/profile`, `PUT /api/profile`, `POST /api/skills` (all worker-authenticated).

- [ ] **Step 1: Create `apps/web/src/app/api/profile/route.ts`**

```ts
import { NextRequest } from "next/server";
import { profileSchema } from "@mp/shared";
import { updateProfile, getProfileByUserId } from "@mp/core";
import { json, errorResponse, requireAuth } from "@/lib/http";

export async function GET(req: NextRequest) {
  try {
    const { userId } = requireAuth(req);
    return json(await getProfileByUserId(userId));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { userId } = requireAuth(req);
    const body = profileSchema.parse(await req.json());
    return json(await updateProfile(userId, body));
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 2: Create `apps/web/src/app/api/skills/route.ts`**

```ts
import { NextRequest } from "next/server";
import { addSkillSchema } from "@mp/shared";
import { addSkillWithCredential } from "@mp/core";
import { json, errorResponse, requireAuth } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const { userId } = requireAuth(req);
    const body = addSkillSchema.parse(await req.json());
    return json(await addSkillWithCredential(userId, body), 201);
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 3: Verify the app builds**

Run: `pnpm --filter @mp/web build`
Expected: build succeeds; `/api/profile` and `/api/skills` listed.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add worker profile and skills API routes"
```

---

### Task 13: Admin route handlers — review queue + decision

**Files:**
- Create: `apps/web/src/app/api/admin/verifications/route.ts`, `apps/web/src/app/api/admin/verifications/[id]/route.ts`

**Interfaces:**
- Consumes: `requireAdmin`, `@mp/core` (`listPendingCredentials`, `reviewCredential`), `@mp/shared` (`reviewSchema`).
- Produces: `GET /api/admin/verifications` (pending queue, admin only), `POST /api/admin/verifications/[id]` (approve/reject, admin only).

- [ ] **Step 1: Create `apps/web/src/app/api/admin/verifications/route.ts`**

```ts
import { NextRequest } from "next/server";
import { listPendingCredentials } from "@mp/core";
import { json, errorResponse, requireAdmin } from "@/lib/http";

export async function GET(req: NextRequest) {
  try {
    requireAdmin(req);
    return json(await listPendingCredentials());
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 2: Create `apps/web/src/app/api/admin/verifications/[id]/route.ts`**

```ts
import { NextRequest } from "next/server";
import { reviewSchema } from "@mp/shared";
import { reviewCredential } from "@mp/core";
import { json, errorResponse, requireAdmin } from "@/lib/http";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { userId } = requireAdmin(req);
    const { id } = await ctx.params;
    const body = reviewSchema.parse(await req.json());
    return json(await reviewCredential(userId, id, body));
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 3: Verify the app builds**

Run: `pnpm --filter @mp/web build`
Expected: build succeeds; admin routes listed.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add admin verification review API routes"
```

---

### Task 14: Public directory route + end-to-end API test

**Files:**
- Create: `apps/web/src/app/api/directory/route.ts`, `apps/web/test/api.e2e.test.ts`, `apps/web/vitest.config.ts`
- Modify: `apps/web/package.json` (add `test` script + vitest dep)

**Interfaces:**
- Consumes: all prior route handlers via direct import, `@mp/core`, `@mp/db`.
- Produces: `GET /api/directory` (public, filtered search); a Vitest suite that drives register → profile → skill → admin approve → directory by calling the route handlers directly.

- [ ] **Step 1: Create `apps/web/src/app/api/directory/route.ts`**

```ts
import { NextRequest } from "next/server";
import { directoryQuerySchema } from "@mp/shared";
import { searchWorkers } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function GET(req: NextRequest) {
  try {
    const params = Object.fromEntries(req.nextUrl.searchParams);
    const query = directoryQuerySchema.parse(params);
    return json(await searchWorkers(query));
  } catch (e) {
    return errorResponse(e);
  }
}
```

- [ ] **Step 2: Create `apps/web/vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import { config } from "dotenv";

config({ path: "../../.env.test" });

export default defineConfig({
  test: { environment: "node", fileParallelism: false, globals: true },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});
```

- [ ] **Step 3: Update `apps/web/package.json`**

Set `"test": "vitest run"` and add to `devDependencies`:
```json
"vitest": "^2.1.0",
"dotenv": "^16.4.0"
```

- [ ] **Step 4: Write the failing e2e test `apps/web/test/api.e2e.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@mp/db";
import { POST as register } from "@/app/api/auth/register/route";
import { PUT as putProfile } from "@/app/api/profile/route";
import { POST as postSkill } from "@/app/api/skills/route";
import { GET as adminQueue } from "@/app/api/admin/verifications/route";
import { POST as review } from "@/app/api/admin/verifications/[id]/route";
import { GET as directory } from "@/app/api/directory/route";
import { signToken } from "@mp/core";

function req(url: string, method: string, body?: unknown, token?: string) {
  return new NextRequest(`http://t${url}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

beforeEach(async () => {
  await prisma.credential.deleteMany();
  await prisma.workerSkill.deleteMany();
  await prisma.workerProfile.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.user.deleteMany();
});

describe("API e2e: register -> verify -> directory", () => {
  it("shows a worker as verified after admin approval", async () => {
    // register worker
    const regRes = await register(req("/api/auth/register", "POST", { email: "j@x.com", password: "secret123", fullName: "Juan" }));
    const { token, userId } = await regRes.json();

    // profile
    await putProfile(req("/api/profile", "PUT", { fullName: "Juan", city: "Cebu City", primarySkillCategory: "Electrical" }, token));

    // seed skill + admin
    const skill = await prisma.skill.create({ data: { name: "Electrical NC II", category: "Electrical" } });
    const admin = await prisma.user.create({ data: { email: "a@x.com", passwordHash: "x", role: "ADMIN" } });
    const adminToken = signToken({ userId: admin.id, role: "ADMIN" });

    // submit credential
    await postSkill(req("/api/skills", "POST", { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-1" }, token));

    // admin queue has 1
    const queue = await (await adminQueue(req("/api/admin/verifications", "GET", undefined, adminToken))).json();
    expect(queue).toHaveLength(1);

    // approve
    await review(req(`/api/admin/verifications/${queue[0].id}`, "POST", { decision: "VERIFIED" }, adminToken), {
      params: Promise.resolve({ id: queue[0].id }),
    });

    // directory shows verified worker
    const results = await (await directory(req("/api/directory?verifiedOnly=true&skillCategory=Electrical", "GET"))).json();
    expect(results).toHaveLength(1);
    expect(results[0].verifiedSkills).toContain("Electrical NC II");
    expect(userId).toBeTruthy();
  });

  it("blocks non-admin from the review queue", async () => {
    const regRes = await register(req("/api/auth/register", "POST", { email: "j@x.com", password: "secret123", fullName: "Juan" }));
    const { token } = await regRes.json();
    const res = await adminQueue(req("/api/admin/verifications", "GET", undefined, token));
    expect(res.status).toBe(403);
  });
});
```

- [ ] **Step 5: Run the test to verify it fails**

Run: `pnpm --filter @mp/web test`
Expected: FAIL — `/api/directory/route` not resolvable until Step 1 exists / assertions unmet before wiring. (If Step 1 already added it, the failure will be the missing vitest config/deps until Steps 2–3 are in.)

- [ ] **Step 6: Install deps and run the test to verify it passes**

Run:
```bash
pnpm install
pnpm --filter @mp/web test
```
Expected: PASS (2 tests) — verified worker appears in directory; non-admin gets 403.

- [ ] **Step 7: Run the entire workspace test suite**

Run: `pnpm test`
Expected: all `@mp/core` and `@mp/web` suites PASS.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add public directory route and end-to-end API test"
```

---

## Self-Review Notes

- **Spec coverage:** auth (T6), profiles (T7), skill+credential submission (T8), admin review with state transitions (T9), verified badge data via `verifiedSkills`/`verificationStatus` (T9/T10), public directory search/filter (T10), RBAC (T11 `requireAdmin`, tested T14), Zod validation at boundary (T3 + all routes), file/cert-type rule (T3 `addSkillSchema.refine`). TESDA validation is manual per spec — admin reviews `certNumber` (T9). Local Postgres + Prisma (T1/T2).
- **Deferred (correct per spec):** quizzes, ratings, employer/job posting, file *upload* storage backend (routes accept a `fileUrl`; actual upload widget/storage belongs to Plan #2/#3), web UI, mobile app.
- **Type consistency:** enum string literals (`WORKER`/`ADMIN`, `PENDING`/`VERIFIED`/`REJECTED`, `TESDA_NC`/`CERTIFICATE`/`DIPLOMA`) identical across schema, shared, and services. `reviewCredential(adminId, credentialId, ReviewInput)` signature consistent T9↔T13. `searchWorkers(DirectoryQuery)` shape consistent T10↔T14.
```
