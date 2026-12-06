import { defineConfig, devices } from "@playwright/test";

// Phase C (C6) E2E — runs against a REAL local stack, all booted by
// Playwright's webServer:
//   backend  : e2e/boot-backend.sh — private replica-set mongod (27025)
//              + e2e/seed.mjs + the real Express backend on 5975
//   storefront: production build of this repo on 3100
//   admin    : e2e/boot-admin.sh — production build of the platform
//              repo's admin panel on 3200
// Projects: desktop Chromium + a mobile 360px Pixel-style viewport.
// The COD flow spec runs under BOTH projects (the mobile project is
// the mobile quick-pass); admin/tracking specs are desktop-only.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 360, height: 740 },
      },
    },
  ],
  webServer: [
    {
      command: "bash e2e/boot-backend.sh",
      url: "http://127.0.0.1:5975/",
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "npm run build && npm run start -- --port 3100",
      url: "http://127.0.0.1:3100",
      timeout: 600_000,
      reuseExistingServer: !process.env.CI,
      env: { NEXT_PUBLIC_API_URL: "http://127.0.0.1:5975" },
    },
    {
      command: "bash e2e/boot-admin.sh",
      url: "http://127.0.0.1:3200",
      timeout: 600_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
