import type { NextConfig } from "next";
import path from "node:path";
import { config as loadEnv } from "dotenv";

// Secrets live in the monorepo-root .env (shared with @mp/db and the test
// configs), but Next only auto-loads .env files from apps/web. Without this the
// server starts fine and every DB-backed route fails at request time instead
// ("client password must be a string"), so load the root file up front.
loadEnv({ path: path.join(__dirname, "..", "..", ".env"), quiet: true });

const config: NextConfig = {
  transpilePackages: ["@mp/core", "@mp/shared", "@mp/db"],
  // argon2 is a native module: keep it external to the server bundle so its
  // prebuilt binary is required at runtime instead of being bundled. This is
  // the canonical Next mechanism and works under both Turbopack and webpack.
  serverExternalPackages: ["argon2"],
};

export default config;
