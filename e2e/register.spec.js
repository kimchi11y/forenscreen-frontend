import { expect, test } from "@playwright/test";
import { PNG, json, mockSignedIn } from "./mocks";

test("signed-out visitors are sent to login", async ({ page }) => {
  await page.route("**/api/auth/**", (route) => json(route, null));
  await page.goto("/assets");
  await expect(page).toHaveURL(/\/login/);
});

test("a signed-in user registers an original after confirming", async ({ page }) => {
  await mockSignedIn(page);
  await page.route("**/assets?*", (route) => json(route, { assets: [] }));
  await page.route("**/upload-asset/", (route) =>
    json(route, { id: 42, file_name: "photo.png", phash: "ab", sha256: "cd" }),
  );

  await page.goto("/assets");
  await page.locator('input[type="file"]').first().setInputFiles(PNG);
  await page.getByRole("button", { name: "Register", exact: true }).click();

  await expect(page.getByText("Original registered")).toBeVisible();
});
