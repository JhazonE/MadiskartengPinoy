import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@mp/core", "@mp/shared", "@mp/db"],
  // argon2 is a native module: keep it external to the server bundle so its
  // prebuilt binary is required at runtime instead of being bundled. This is
  // the canonical Next mechanism and works under both Turbopack and webpack.
  serverExternalPackages: ["argon2"],
};

export default config;
