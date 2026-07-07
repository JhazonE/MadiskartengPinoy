import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { config as loadEnv } from "dotenv";
import path from "node:path";

loadEnv({ path: path.join(__dirname, "..", "..", "..", ".env") });

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const SKILLS: { name: string; category: string }[] = [
  { name: "Masonry NC II", category: "Masonry" },
  { name: "Electrical Installation and Maintenance NC II", category: "Electrical" },
  { name: "Plumbing NC II", category: "Plumbing" },
  { name: "Carpentry NC II", category: "Carpentry" },
  { name: "Shielded Metal Arc Welding NC II", category: "Welding" },
  { name: "Automotive Servicing NC II", category: "Automotive" },
  { name: "RAC Servicing (DomRAC) NC II", category: "HVAC/Refrigeration" },
  { name: "Computer Systems Servicing NC II", category: "IT/Computer" },
  { name: "Academic Tutoring", category: "Tutoring" },
  { name: "Housekeeping NC II", category: "Housekeeping" },
];

async function main() {
  for (const s of SKILLS) {
    await prisma.skill.upsert({
      where: { name: s.name },
      update: { category: s.category },
      create: s,
    });
  }
  console.log(`Seeded ${SKILLS.length} skills.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
