import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 60000,
  expect: { timeout: 15000 },
  retries: 0,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "playwright-results.json" }]],
  use: {
    baseURL: "http://127.0.0.1:3000",
    headless: true,
    launchOptions: {
      executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      args: ["--no-sandbox", "--disable-gpu"],
    },
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
  },
});
