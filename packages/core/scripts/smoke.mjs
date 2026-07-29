// End-to-end smoke against a running dev server (Web UI plan, Task 11 Step 4).
// Drives the same HTTP endpoints the browser UI calls:
//   register worker -> edit profile -> add TESDA skill -> admin login -> approve -> directory verifiedOnly
// The ADMIN user is created out-of-band using the app's own password hasher.
//
// Usage:
//   pnpm --filter @mp/web dev          # in another terminal
//   pnpm --filter @mp/core smoke
//
// Runs against the DEV database in the root .env and creates real rows; every
// record it makes is timestamp-scoped and deleted again in the cleanup step.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

// Load the root .env before @mp/db is imported: its PrismaPg adapter reads
// DATABASE_URL at module-evaluation time.
const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.join(here, "..", "..", "..", ".env"), quiet: true });

// Relative source imports: this script runs from inside packages/core via tsx,
// and a package cannot resolve itself by name.
const { prisma } = await import("../../db/src/index.ts");
const { hashPassword } = await import("../src/password.ts");

// Override with SMOKE_BASE_URL when the dev server is on a non-default port.
const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

const stamp = Date.now();
const WORKER_EMAIL = `smoke.worker.${stamp}@example.com`;
const ADMIN_EMAIL = `smoke.admin.${stamp}@example.com`;
const PASSWORD = "smoke-password-123";
const CITY = `Smoketown${stamp}`; // unique so the directory assertion cannot match pre-existing rows

let failures = 0;
function check(label, cond, detail = "") {
  console.log(`${cond ? "  PASS" : "  FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!cond) failures++;
}

async function api(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

async function main() {
  console.log("\n=== Task 11 Step 4: end-to-end smoke ===\n");

  console.log("[0] Preconditions");
  const skillCount = await prisma.skill.count();
  check("skills catalog seeded", skillCount >= 10, `${skillCount} skills`);
  const catalog = await api("/api/skills");
  check("GET /api/skills (public, no auth) -> 200", catalog.status === 200, `status ${catalog.status}`);
  const tesdaSkill = Array.isArray(catalog.data) ? catalog.data.find((s) => s.name === "Plumbing NC II") : null;
  check("catalog contains Plumbing NC II", !!tesdaSkill);
  if (!tesdaSkill) throw new Error("cannot continue without a skill");

  console.log("\n[1] Register worker (POST /api/auth/register)");
  const reg = await api("/api/auth/register", { method: "POST", body: { email: WORKER_EMAIL, password: PASSWORD, fullName: "Smoke Test Worker" } });
  check("register -> 201 with token", reg.status === 201 && !!reg.data?.token, `status ${reg.status}`);
  const workerToken = reg.data.token;

  console.log("\n[2] Edit profile (PUT /api/profile)");
  const put = await api("/api/profile", {
    method: "PUT", token: workerToken,
    body: { fullName: "Smoke Test Worker", phone: "09171234567", region: "NCR", city: CITY, bio: "Smoke test bio", primarySkillCategory: "Plumbing" },
  });
  check("profile PUT -> 200", put.status === 200, `status ${put.status}`);
  const got = await api("/api/profile", { token: workerToken });
  check("profile GET reflects the edit", got.data?.city === CITY, `city=${got.data?.city}`);

  console.log("\n[3] Add TESDA_NC skill (POST /api/skills)");
  const bad = await api("/api/skills", { method: "POST", token: workerToken, body: { skillId: tesdaSkill.id, credentialType: "TESDA_NC" } });
  check("TESDA_NC without certNumber -> 400 (refine enforced at HTTP boundary)", bad.status === 400, `status ${bad.status}`);
  const add = await api("/api/skills", { method: "POST", token: workerToken, body: { skillId: tesdaSkill.id, credentialType: "TESDA_NC", certNumber: `NC-${stamp}` } });
  check("add skill -> 201", add.status === 201, `status ${add.status}`);

  // A second skill that is deliberately never reviewed, so [8c] can prove the
  // public profile hides PENDING credentials.
  const secondSkill = Array.isArray(catalog.data) ? catalog.data.find((s) => s.id !== tesdaSkill.id) : null;
  if (secondSkill) {
    const addPending = await api("/api/skills", { method: "POST", token: workerToken, body: { skillId: secondSkill.id, credentialType: "TESDA_NC", certNumber: `NC-PENDING-${stamp}` } });
    check("add a second skill left PENDING -> 201", addPending.status === 201, `${secondSkill.name}`);
  }

  console.log("\n[4] Directory before approval");
  const beforeAll = await api(`/api/directory?city=${encodeURIComponent(CITY)}`);
  check("worker appears in unfiltered directory", Array.isArray(beforeAll.data) && beforeAll.data.length === 1, `${beforeAll.data?.length} result(s)`);
  const beforeVerified = await api(`/api/directory?city=${encodeURIComponent(CITY)}&verifiedOnly=true`);
  check("worker ABSENT from verifiedOnly (still PENDING)", Array.isArray(beforeVerified.data) && beforeVerified.data.length === 0, `${beforeVerified.data?.length} result(s)`);

  console.log("\n[5] Create ADMIN out-of-band + log in");
  await prisma.user.create({ data: { email: ADMIN_EMAIL, passwordHash: await hashPassword(PASSWORD), role: "ADMIN" } });
  const adminLogin = await api("/api/auth/login", { method: "POST", body: { email: ADMIN_EMAIL, password: PASSWORD } });
  check("admin login -> 200 with role ADMIN", adminLogin.status === 200 && adminLogin.data?.role === "ADMIN", `status ${adminLogin.status}, role ${adminLogin.data?.role}`);
  const adminToken = adminLogin.data.token;

  console.log("\n[6] Admin authorization boundary");
  const asWorker = await api("/api/admin/verifications", { token: workerToken });
  check("worker token rejected from admin queue (403)", asWorker.status === 403, `status ${asWorker.status}`);
  const anon = await api("/api/admin/verifications");
  check("anonymous rejected from admin queue (401)", anon.status === 401, `status ${anon.status}`);

  console.log("\n[7] Review queue + approve");
  const queue = await api("/api/admin/verifications", { token: adminToken });
  check("admin queue -> 200", queue.status === 200, `status ${queue.status}`);
  const mine = Array.isArray(queue.data) ? queue.data.find((c) => c.certNumber === `NC-${stamp}`) : null;
  check("submitted credential is in the pending queue", !!mine);
  check("queue row shape matches ReviewQueue's PendingCredential", !!mine && "type" in mine && "fileUrl" in mine && "certNumber" in mine && "submittedAt" in mine);
  const approve = await api(`/api/admin/verifications/${mine.id}`, { method: "POST", token: adminToken, body: { decision: "VERIFIED" } });
  check("approve -> 200 VERIFIED", approve.status === 200 && approve.data?.verificationStatus === "VERIFIED", `status ${approve.status}, ${approve.data?.verificationStatus}`);
  const requeue = await api("/api/admin/verifications", { token: adminToken });
  check("approved credential drops out of the queue", !requeue.data.some((c) => c.id === mine.id));
  const double = await api(`/api/admin/verifications/${mine.id}`, { method: "POST", token: adminToken, body: { decision: "VERIFIED" } });
  check("double-review rejected (ALREADY_REVIEWED, non-2xx)", double.status >= 400, `status ${double.status}`);

  console.log("\n[8] Directory after approval");
  const afterVerified = await api(`/api/directory?city=${encodeURIComponent(CITY)}&verifiedOnly=true`);
  check("worker NOW appears under verifiedOnly", Array.isArray(afterVerified.data) && afterVerified.data.length === 1, `${afterVerified.data?.length} result(s)`);
  const row = afterVerified.data?.[0];
  // verifiedSkills is string[] of skill names; WorkerCard shows the Verified
  // badge when .length > 0 and lists each name.
  check("row carries a non-empty verifiedSkills[] (drives the Verified badge)", Array.isArray(row?.verifiedSkills) && row.verifiedSkills.length > 0, `verifiedSkills=${JSON.stringify(row?.verifiedSkills)}`);
  check("verified skill is the one that was approved", row?.verifiedSkills?.includes("Plumbing NC II"), `${JSON.stringify(row?.verifiedSkills)}`);

  console.log("\n[8b] Home hero featured credentials");
  const featured = await api("/api/directory/featured");
  check("featured -> 200 with an array", featured.status === 200 && Array.isArray(featured.data), `status ${featured.status}`);
  // The worker just approved is the most recent verification, so it leads.
  const mineFeatured = featured.data?.find((f) => f.city === CITY);
  check("the just-approved credential is featured", Boolean(mineFeatured), mineFeatured ? `${mineFeatured.fullName} — ${mineFeatured.skillName}` : "not found");
  check("featured row carries credential provenance", Boolean(mineFeatured?.credentialType && mineFeatured?.verifiedAt), `type=${mineFeatured?.credentialType} verifiedAt=${mineFeatured?.verifiedAt}`);
  check("featured never exposes an unverified credential", (featured.data ?? []).every((f) => Boolean(f.verifiedAt)), `${featured.data?.length} row(s)`);

  console.log("\n[8c] Public worker detail page");
  const detail = await api(`/api/directory/${row.id}`);
  check("detail -> 200", detail.status === 200, `status ${detail.status}`);
  check("detail carries the public profile", detail.data?.fullName === "Smoke Test Worker" && detail.data?.city === CITY, `${detail.data?.fullName} — ${detail.data?.city}`);
  const detailNames = (detail.data?.verifiedSkills ?? []).map((s) => s.name);
  check("detail lists the approved skill with provenance", detail.data?.verifiedSkills?.[0]?.credentialType === "TESDA_NC" && Boolean(detail.data?.verifiedSkills?.[0]?.verifiedAt), `${JSON.stringify(detailNames)}`);
  // The second skill was submitted but never reviewed: it must not be public.
  check("detail HIDES the still-pending skill", detailNames.length === 1 && !JSON.stringify(detail.data).includes(`NC-PENDING-${stamp}`), `${JSON.stringify(detailNames)}`);
  check("detail never leaks admin review fields", !JSON.stringify(detail.data).includes("reviewNote") && !JSON.stringify(detail.data).includes("reviewedByAdminId"));
  const missing = await api("/api/directory/definitely-not-a-real-id");
  check("unknown worker id -> 404", missing.status === 404, `status ${missing.status}`);

  console.log("\n[9] Cleanup");
  const worker = await prisma.user.findUnique({ where: { email: WORKER_EMAIL }, include: { profile: true } });
  const wsIds = (await prisma.workerSkill.findMany({ where: { workerProfileId: worker.profile.id }, select: { id: true } })).map((w) => w.id);
  await prisma.credential.deleteMany({ where: { workerSkillId: { in: wsIds } } });
  await prisma.workerSkill.deleteMany({ where: { id: { in: wsIds } } });
  await prisma.workerProfile.delete({ where: { id: worker.profile.id } });
  await prisma.user.deleteMany({ where: { email: { in: [WORKER_EMAIL, ADMIN_EMAIL] } } });
  console.log("  removed smoke worker, admin, profile, skill, credential");

  console.log(`\n=== ${failures === 0 ? "SMOKE PASSED" : `SMOKE FAILED (${failures} check(s))`} ===\n`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((e) => { console.error("\nSMOKE ERROR:", e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
