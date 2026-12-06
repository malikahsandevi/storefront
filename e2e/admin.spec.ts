// Admin E2E: login with mandatory 2FA enrolment -> create a product in
// the panel -> it appears on the storefront -> process an existing
// order (status pending -> processing) and see the change reflected
// through guest tracking.
import { test, expect } from "@playwright/test";
import {
  ADMIN, STOREFRONT, adminLogin, fieldControl, placeGuestOrder, trackGuest,
  type PlacedOrder,
} from "./helpers";

const ORDER_EMAIL = "admin-flow@test.local";
let order: PlacedOrder;

test.beforeAll(async () => {
  order = await placeGuestOrder(ORDER_EMAIL);
});

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop project only");
});

test("admin login, product creation reaches the storefront, order processing reflects in tracking", async ({ page }) => {
  await adminLogin(page);

  // --- Create a product in the panel --------------------------------
  const stamp = Date.now().toString().slice(-6);
  const productName = `E2E Admin Product ${stamp}`;
  const productSku = `E2E-ADM-${stamp}`;
  await page.goto(`${ADMIN}/products`);
  await page.getByRole("button", { name: /Add Product/ }).first().click();

  await fieldControl(page, "Product Name").fill(productName);
  await fieldControl(page, "SKU / Code").fill(productSku);
  // Category -> Grocery, Sub Category -> Rice & Grains (custom selects)
  await fieldControl(page, "Category", "button").click();
  await page.getByRole("button", { name: /· Grocery$/ }).click();
  await fieldControl(page, "Sub Category", "button").click();
  await page.getByRole("button", { name: /Rice & Grains$/ }).click();
  await fieldControl(page, "Sale Price ($)").fill("2500");
  await fieldControl(page, "Stock Quantity").fill("8");
  await fieldControl(page, "Full Description", "textarea").fill("Created by the Playwright admin E2E spec.");
  await page.getByRole("button", { name: /Create Product/ }).click();

  // The new product shows in the admin list…
  await expect(page.getByText(productName)).toBeVisible({ timeout: 20_000 });

  // …and on the storefront shop.
  const slug = productName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await page.goto(`${STOREFRONT}/product/${slug}`);
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();

  // --- Process the existing order ------------------------------------
  await page.goto(`${ADMIN}/orders`);
  await page.getByText(order.orderNumber).first().click();
  await page.getByRole("button", { name: /Edit Orders/ }).click();
  await fieldControl(page, "Order Status", "button").click();
  await page.getByRole("button", { name: "Processing", exact: true }).click();
  await page.getByRole("button", { name: "Save Changes", exact: true }).click();

  // The status change is real: guest tracking now reports processing.
  await expect
    .poll(async () => (await trackGuest(order.orderNumber, ORDER_EMAIL)).json?.status, { timeout: 20_000 })
    .toBe("processing");
});
