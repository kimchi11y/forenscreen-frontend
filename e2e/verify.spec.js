import { expect, test } from "@playwright/test";
import { mockSignedIn } from "./mocks";

test("Verify a fingerprint keeps a signed-in user in the app shell", async ({ page }) => {
  await mockSignedIn(page);
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Verify a fingerprint" }).first().click();

  await expect(page).toHaveURL(/\/app\/verify/);
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();
});
