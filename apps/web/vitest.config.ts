import { defineConfig } from "vitest/config";
import { config } from "dotenv";
import { fileURLToPath } from "url";

config({ path: "../../.env.test" });

export default defineConfig({
  test: { environment: "node", fileParallelism: false, globals: true },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  esbuild: { jsx: "automatic" },
});
