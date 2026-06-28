import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Test config is kept separate from vite.config.ts so the dev/build type-check
// (tsconfig.node.json includes only vite.config.ts) stays clean.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test-setup.ts",
  },
});
