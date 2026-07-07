import path from "node:path";
import { config as loadEnv } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Prisma 7 no longer auto-loads .env and the datasource url no longer lives in
// schema.prisma. Load the monorepo-root .env so migrate/introspect commands can
// reach the dev database, then hand the url to the CLI via `datasource`.
loadEnv({ path: path.join(__dirname, "..", "..", ".env") });

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  datasource: {
    url: env("DATABASE_URL"),
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
