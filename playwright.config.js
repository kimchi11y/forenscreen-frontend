import { defineConfig } from "@playwright/test";

// Everything the app talks to (API and Neon Auth) is mocked in e2e/, so the
// dev server needs no backend, database or real account.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "https://localhost:5173", ignoreHTTPSErrors: true },
  webServer: {
    command: "npx vite --port 5173 --strictPort",
    url: "https://localhost:5173",
    ignoreHTTPSErrors: true,
    reuseExistingServer: true,
    env: {
      VITE_API_BASE_URL: "http://127.0.0.1:8000",
      VITE_NEON_AUTH_URL: "https://localhost:5173/api/auth",
    },
  },
});
