// Storefront COD flow: home -> product -> add to cart -> guest checkout
// -> place order -> success screen shows the order number.
// Runs under BOTH projects: desktop is the full pass, the mobile
// (360px) project is the mobile quick-pass of the same flow.
import { test, expect } from "@playwright/test";
import { STOREFRONT } from "./helpers";

test("guest COD checkout places an order and shows its order number", async ({ page }) => {
  // The stack shares this VM's 1.5 CPUs with three servers; the live
  // price quote can be slow under load, so this spec gets a bigger
  // budget and waits for the quote-driven button state explicitly.
  test.setTimeout(240_000);
  await page.goto(`${STOREFRONT}/`);
  await expect(page.getByRole("link", { name: "Basmati Rice 5kg" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Basmati Rice 5kg" }).first().click();

  await expect(page).toHaveURL(/\/product\/basmati-rice-5kg/);
  // The product's own buy-row button is the first Add to Cart on the
  // page (related-product cards below carry their own).
  await page.getByRole("button", { name: "Add to Cart" }).first().click();

  await page.goto(`${STOREFRONT}/checkout`);
  const email = `e2e-guest-${Date.now()}@test.local`;
  await page.locator("#co-first").fill("E2E");
  await page.locator("#co-last").fill("Guest");
  await page.locator("#co-email").fill(email);
  await page.locator("#co-phone").fill("+92 300 9998877");
  await page.locator("#co-street").fill("9 E2E Road");
  await page.locator("#co-city").fill("Karachi");
  await page.locator("#co-state").fill("Sindh");
  await page.locator("#co-zip").fill("75000");
  await page.locator("#co-country").fill("Pakistan");

  // By design the checkout shows guests a closable sign-in popup once;
  // dismiss it and continue as guest.
  const signInDialog = page.getByRole("dialog", { name: "Sign in" });
  if (await signInDialog.isVisible().catch(() => false)) {
    await signInDialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(signInDialog).toBeHidden();
  }

  const placeOrderBtn = page.getByRole("button", { name: "Place Order" });
  await expect(placeOrderBtn).toBeEnabled({ timeout: 60_000 });
  await placeOrderBtn.click();

  await expect(page.getByRole("heading", { name: /Order placed/ })).toBeVisible();
  const confirmation = await page.locator("body").innerText();
  const match = confirmation.match(/ORD-[A-Z0-9][A-Z0-9-]*/);
  expect(match, "success screen should show an order number").toBeTruthy();
});
