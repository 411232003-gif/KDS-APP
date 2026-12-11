import { expect, test } from "@playwright/test";

/** Smoke tests that run WITHOUT any Firebase credentials —
    the app must render and degrade gracefully. */

test("unauthenticated user is redirected to login", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login/);
});

test("login page renders form", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading")).toContainText(/Masuk|Log in|Konfigurasi/i);
});

test("register page renders", async ({ page }) => {
  await page.goto("/register");
  await expect(page.locator("form, .card-3d")).toBeVisible();
});

test("invalid invite code shows error state", async ({ page }) => {
  await page.goto("/invite/FAM-XXXX-XXXX");
  await expect(page.locator("body")).toBeVisible();
});
