import { expect, test } from "@playwright/test";
import { PNG, json } from "./mocks";

test("public check shows the verdict for an uploaded image", async ({ page }) => {
  await page.route("**/upload", (route) =>
    json(route, {
      files: [
        {
          file_id: 1,
          verification_status: "VERIFIED_AUTHENTIC",
          matched_asset: { original_asset_id: 7, match_method: "sha256_exact" },
        },
      ],
    }),
  );

  await page.goto("/check");
  await page.locator("#check-file").setInputFiles(PNG);

  await expect(page.getByText("An exact match is found")).toBeVisible();
});

test("public check shows a friendly error when the server fails", async ({ page }) => {
  await page.route("**/upload", (route) => json(route, { detail: "Server exploded" }, 500));

  await page.goto("/check");
  await page.locator("#check-file").setInputFiles(PNG);

  await expect(page.getByText("Server exploded")).toBeVisible();
});
