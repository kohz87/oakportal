import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { sharedWorkerTests } from "./scripts/vitest/shared-worker-tests.mjs";

const root = fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "");
const shared = sharedWorkerTests(root);
const common = {
  environment: "node" as const,
  setupFiles: ["./tests/setup.ts"],
  // afterAll cleanup loops (deleteTestWorkspace) overran the default 10 s on the slower, loaded CI runner.
  hookTimeout: 120_000,
};

// Two projects: the unit tests that cannot leak state share workers (much less module loading); all the rest, including
// every integration test, runs in a fresh worker per file. See scripts/vitest/shared-worker-tests.mjs.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    globalSetup: ["./tests/global-setup.ts"],
    projects: [
      {
        extends: true,
        test: { ...common, name: "shared-worker", include: shared, isolate: false },
      },
      {
        extends: true,
        test: {
          ...common,
          name: "fresh-worker",
          include: ["src/**/*.test.ts", "src/**/*.test.tsx", "tests/**/*.test.ts"],
          exclude: ["**/node_modules/**", ...shared],
        },
      },
    ],
  },
});
