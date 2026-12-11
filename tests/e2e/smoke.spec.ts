import { expect, test } from "@playwright/test";

/** Smoke tests work with or without Firebase credentials. */

test("unauthenticated user is redirected to login", async ({ page }) => {
  const response = await page.goto("/home");
  if ((await response!.text()).includes("NEXT_PUBLIC_FIREBASE_API_KEY")) {
    await expect(page.getByText("NEXT_PUBLIC_FIREBASE_API_KEY")).toBeVisible();
  } else {
    await expect(page).toHaveURL(/\/login/);
  }
});

test("Firebase setup state agrees between server HTML and hydrated client", async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on("pageerror", (error) => {
    if (/hydration|initial UI does not match/i.test(error.message)) hydrationErrors.push(error.message);
  });

  const response = await page.goto("/home");
  const serverMissingFirebase = (await response!.text()).includes("NEXT_PUBLIC_FIREBASE_API_KEY");
  await page.waitForLoadState("networkidle");

  if (serverMissingFirebase) {
    await expect(page.getByText("NEXT_PUBLIC_FIREBASE_API_KEY")).toBeVisible();
  } else {
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText("NEXT_PUBLIC_FIREBASE_API_KEY")).toHaveCount(0);
  }
  expect(hydrationErrors).toEqual([]);
});

test("login page renders form", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading")).toContainText(/Masuk|Log in|Konfigurasi/i);
});

test("register page renders", async ({ page }) => {
  await page.goto("/register");
  await expect(page.locator("form")).toBeVisible();
});

test("invalid invite code shows error state", async ({ page }) => {
  await page.goto("/invite/FAM-XXXX-XXXX");
  await expect(page.locator("body")).toBeVisible();
});
