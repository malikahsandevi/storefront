// Guest tracking: an order created via the API in setup is tracked on
// the storefront track page — correct details show its status, a wrong
// email shows the generic "no order matches" error (no existence leak).
import { test, expect } from "@playwright/test";
import { STOREFRONT, placeGuestOrder, type PlacedOrder } from "./helpers";

const EMAIL = "track-e2e@test.local";
let order: PlacedOrder;

test.beforeAll(async () => {
  order = await placeGuestOrder(EMAIL);
});

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop project only");
});

test("correct order number + email shows the order status", async ({ page }) => {
  await page.goto(`${STOREFRONT}/track-order`);
  await page.getByLabel("Order number *").fill(order.orderNumber);
  await page.getByLabel("Email you ordered with").fill(EMAIL);
  await page.getByRole("button", { name: "Track Order" }).click();
  await expect(page.getByText(order.orderNumber)).toBeVisible();
  await expect(page.getByText(/pending/i).first()).toBeVisible();
});

test("wrong email shows the generic error", async ({ page }) => {
  await page.goto(`${STOREFRONT}/track-order`);
  await page.getByLabel("Order number *").fill(order.orderNumber);
  await page.getByLabel("Email you ordered with").fill("stranger@test.local");
  await page.getByRole("button", { name: "Track Order" }).click();
  await expect(page.getByText("No order matches those details.")).toBeVisible();
});
