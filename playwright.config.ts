import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 55000,
  expect: { timeout: 9500 },
  use: {
    channel: process.env.PW_BROWSER || "chrome",
    baseURL: "http://127.0.0.1:3210",
    viewport: { width: 390, height: 844 },
    screenshot: "only-on-failure",
  },
});
