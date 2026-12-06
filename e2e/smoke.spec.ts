// Smoke: the storefront renders and the catalogue is populated from
// the real backend. This is the minimum spec CI must keep green.
import { test, expect } from "@playwright/test";
import { STOREFRONT } from "./helpers";

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop project only");
});

test("home page renders with seeded catalogue products", async ({ page }) => {
  await page.goto(`${STOREFRONT}/`);
  await expect(page.getByRole("link", { name: "Basmati Rice 5kg" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Cooking Oil 1L" }).first()).toBeVisible();
});

test("shop page lists products", async ({ page }) => {
  await page.goto(`${STOREFRONT}/shop`);
  await expect(page.getByRole("link", { name: "Basmati Rice 5kg" }).first()).toBeVisible();
});
