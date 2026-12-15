import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3205",
    channel: "chrome",
    headless: true,
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -p 3205",
    url: "http://127.0.0.1:3205",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
