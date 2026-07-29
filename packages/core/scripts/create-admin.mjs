// Create (or promote) an ADMIN user. Admin accounts are intentionally not
// creatable through the public register form, which always creates a WORKER —
// so they are made out-of-band here, using the app's own argon2 hasher.
//
// Usage:
//   pnpm --filter @mp/core admin:create <email> <password>
//
// If the email already exists the account is promoted to ADMIN and its password
// is reset to the one supplied, so this is safe to re-run.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.join(here, "..", "..", "..", ".env"), quiet: true });

const { prisma } = await import("../../db/src/index.ts");
const { hashPassword } = await import("../src/password.ts");

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error("Usage: pnpm --filter @mp/core admin:create <email> <password>");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const passwordHash = await hashPassword(password);
const existing = await prisma.user.findUnique({ where: { email } });

const user = await prisma.user.upsert({
  where: { email },
  update: { role: "ADMIN", passwordHash },
  create: { email, passwordHash, role: "ADMIN" },
});

console.log(existing ? `Promoted existing user to ADMIN: ${user.email}` : `Created ADMIN: ${user.email}`);
console.log("Log in at /login — you will be redirected to /admin.");

await prisma.$disconnect();
