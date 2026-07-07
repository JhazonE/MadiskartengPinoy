import type { NextConfig } from "next";
const config: NextConfig = {
  transpilePackages: ["@mp/core", "@mp/shared", "@mp/db"],
  serverExternalPackages: ["argon2"],
  webpack: (webpackConfig, { isServer }) => {
    if (isServer) {
      webpackConfig.externals = [...(webpackConfig.externals ?? []), "argon2"];
    }
    return webpackConfig;
  },
};
export default config;
