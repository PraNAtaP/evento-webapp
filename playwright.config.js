import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const phpBinary =
    process.env.PHP_BINARY ||
    (process.platform === "darwin" && fs.existsSync("/opt/homebrew/bin/php")
        ? "/opt/homebrew/bin/php"
        : "php");

const useTestingEnv = fs.existsSync(".env.testing");
const port = process.env.PLAYWRIGHT_PORT || (useTestingEnv ? "8001" : "8000");
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${port}`;
const envFlag = useTestingEnv ? "--env=testing " : "";

/**
 * Konfigurasi Playwright E2E Testing untuk EVENTO
 */
export default defineConfig({
    testDir: "./tests/e2e",
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: [["list"], ["html", { open: "never" }]],
    use: {
        baseURL,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
        video: "retain-on-failure",
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },
    ],
    /* Jalankan PHP artisan serve (otomatis pakai .env.testing & port 8001 jika tersedia) */
    webServer: {
        command: `${phpBinary} artisan serve ${envFlag}--port=${port} --host=127.0.0.1`,
        url: baseURL,
        reuseExistingServer: !useTestingEnv,
        timeout: 120 * 1000,
    },
});
