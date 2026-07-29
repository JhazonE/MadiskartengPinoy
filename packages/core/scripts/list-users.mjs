import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.join(here, "..", "..", "..", ".env"), quiet: true });

const { prisma } = await import("../../db/src/index.ts");

const users = await prisma.user.findMany({
  select: { email: true, role: true, createdAt: true },
  orderBy: { createdAt: "asc" },
});
console.log(`total users: ${users.length}`);
for (const u of users) console.log(`  ${u.role.padEnd(6)}  ${u.email}`);
await prisma.$disconnect();
