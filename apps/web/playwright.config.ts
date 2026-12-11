import { defineConfig, devices } from "@playwright/test";

// E2E_BASE_URL points the tests at a deployed preview or production.
// Without it, tests run against a local production build in workerd.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:4173";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "pnpm run preview --port 4173 --strictPort",
        url: "http://localhost:4173/api/health",
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
