/**
 * Seeds the dev database with a skill catalog and a few verified workers so the
 * directory and home hero have realistic content to render. Safe to re-run.
 * Never point this at production.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.join(here, "..", "..", "..", ".env"), quiet: true });

const { prisma } = await import("../../db/src/index.ts");
const { registerWorker } = await import("../src/auth.service.ts");
const { updateProfile } = await import("../src/profile.service.ts");
const { addSkillWithCredential } = await import("../src/skill.service.ts");
const { reviewCredential } = await import("../src/verification.service.ts");

const CATALOG = [
  ["Electrical Installation and Maintenance NC II", "Electrical"],
  ["Wiring and Lighting Systems NC I", "Electrical"],
  ["Plumbing NC II", "Plumbing"],
  ["Pipefitting NC II", "Plumbing"],
  ["Masonry NC II", "Masonry"],
  ["Tile Setting NC II", "Masonry"],
  ["Carpentry NC II", "Carpentry"],
  ["Shielded Metal Arc Welding NC II", "Welding"],
  ["Automotive Servicing NC I", "Automotive"],
  ["Mathematics Tutoring", "Tutoring"],
];

const WORKERS = [
  { email: "ramon@example.com", fullName: "Ramon Bautista", city: "Cebu City", region: "Central Visayas", phone: "09171234567", category: "Electrical", skills: ["Electrical Installation and Maintenance NC II", "Wiring and Lighting Systems NC I"], verify: 2, bio: "Fifteen years wiring homes and small commercial spaces around Cebu." },
  { email: "leticia@example.com", fullName: "Leticia Ramos", city: "Davao City", region: "Davao Region", phone: "09181234567", category: "Plumbing", skills: ["Plumbing NC II", "Pipefitting NC II"], verify: 1, bio: "Residential plumbing, repipes and leak repair." },
  { email: "arnel@example.com", fullName: "Arnel Marquez", city: "Quezon City", region: "Metro Manila", phone: "09191234567", category: "Masonry", skills: ["Masonry NC II", "Tile Setting NC II"], verify: 2, bio: "Concrete, blockwork and tile finishing." },
  { email: "divina@example.com", fullName: "Divina Sarmiento", city: "Iloilo City", region: "Western Visayas", phone: "09201234567", category: "Welding", skills: ["Shielded Metal Arc Welding NC II"], verify: 1, bio: "Structural and fabrication welding." },
  { email: "joel@example.com", fullName: "Joel Villanueva", city: "Baguio City", region: "Cordillera", phone: "09211234567", category: "Carpentry", skills: ["Carpentry NC II"], verify: 1, bio: "Furniture and interior carpentry." },
  { email: "maricel@example.com", fullName: "Maricel Ocampo", city: "Bacolod City", region: "Western Visayas", phone: "09221234567", category: "Tutoring", skills: ["Mathematics Tutoring"], verify: 0, bio: "High school and college algebra tutoring." },
];

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: "seed-admin@example.com" },
    create: { email: "seed-admin@example.com", passwordHash: "seed-only", role: "ADMIN" },
    update: { role: "ADMIN" },
  });

  for (const [name, category] of CATALOG) {
    await prisma.skill.upsert({ where: { name }, create: { name, category }, update: { category } });
  }
  console.log(`skills ready: ${CATALOG.length}`);

  for (const w of WORKERS) {
    const existing = await prisma.user.findUnique({ where: { email: w.email } });
    if (existing) {
      console.log(`skip ${w.email} (already exists)`);
      continue;
    }

    const { userId } = await registerWorker({ email: w.email, password: "devpassword123", fullName: w.fullName });
    await updateProfile(userId, {
      fullName: w.fullName,
      phone: w.phone,
      region: w.region,
      city: w.city,
      bio: w.bio,
      primarySkillCategory: w.category,
    });

    let verified = 0;
    for (const skillName of w.skills) {
      const skill = await prisma.skill.findUnique({ where: { name: skillName } });
      if (!skill) continue;
      const { credentialId } = await addSkillWithCredential(userId, {
        skillId: skill.id,
        credentialType: "TESDA_NC",
        certNumber: `NC-${Math.floor(100000 + Math.random() * 899999)}`,
      });
      if (verified < w.verify) {
        await reviewCredential(admin.id, credentialId, { decision: "VERIFIED" });
        verified++;
      }
    }
    console.log(`created ${w.fullName} (${verified}/${w.skills.length} verified)`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
