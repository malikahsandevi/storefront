// Shared E2E helpers: fixed local-stack URLs + API-level order creation
// (specs that need an existing order create it through the real API in
// setup instead of depending on another spec's browser flow).
export const API = "http://127.0.0.1:5975";
export const STOREFRONT = "http://127.0.0.1:3100";
export const ADMIN = "http://127.0.0.1:3200";

export const ADMIN_EMAIL = "sa@phasec.test";
export const ADMIN_PASSWORD = "PhaseC123!";

export interface ApiResult { status: number; json: unknown; text: string }

export async function apiJson(path: string, init?: RequestInit): Promise<ApiResult> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const text = await res.text();
  let json: unknown = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: res.status, json, text };
}

export async function getProductIdBySlug(slug: string): Promise<string> {
  const { json } = await apiJson(`/api/storefront/products/${slug}`);
  const body = json as { product?: { _id?: string }; _id?: string } | null;
  const product = body?.product || body;
  if (!product?._id) throw new Error(`product ${slug} not found via API`);
  return String(product._id);
}

export interface PlacedOrder { orderNumber: string; _id: string; total: number; status: string }

export async function placeGuestOrder(email: string, slug = "cooking-oil-1l"): Promise<PlacedOrder> {
  const product = await getProductIdBySlug(slug);
  const { status, json, text } = await apiJson("/api/storefront/orders", {
    method: "POST",
    body: JSON.stringify({
      customer: { firstName: "E2E", lastName: "Guest", email, phone: "+92 300 9998877" },
      shippingAddress: { street: "9 E2E Road", city: "Karachi", state: "Sindh", zipCode: "75000", country: "Pakistan" },
      items: [{ product, quantity: 1 }],
      paymentMethod: "Cash on Delivery",
      shippingMethodId: "std",
    }),
  });
  if (status !== 201) throw new Error(`placeGuestOrder failed: ${status} ${text}`);
  return json as PlacedOrder;
}

export interface TrackResult extends ApiResult { json: { status?: string } | null }

/**
 * Full admin-panel login through the real UI, including the mandatory
 * first-login 2FA enrolment: the enrolment screen displays the TOTP
 * secret, we read it from the page and answer with a live otplib code —
 * exactly what a human with an authenticator app would do. (The E2E
 * stack re-seeds on every boot, so the Super Admin always starts
 * unenrolled.)
 */
export async function adminLogin(page: import("@playwright/test").Page) {
  const { authenticator } = await import("otplib");
  authenticator.options = { window: 1 };
  await page.goto(`${ADMIN}/`);
  await page.getByPlaceholder("admin@example.com").fill(ADMIN_EMAIL);
  await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
  await page.locator('form button[type="submit"]').first().click();
  await page.getByText("Or enter this key manually").waitFor({ timeout: 20_000 });
  const secret = (await page.locator("code").first().innerText()).trim();
  await page.getByPlaceholder("123456").fill(authenticator.generate(secret));
  await page.getByRole("button", { name: "Confirm & Sign In" }).click();
  await page.getByRole("link", { name: /Products/ }).first().waitFor({ timeout: 20_000 });
}

/**
 * The FormModal control for a label: the first input/button/textarea
 * FOLLOWING the label in document order (the panel renders label and
 * control as siblings, not in a shared wrapper).
 */
export function fieldControl(
  page: import("@playwright/test").Page,
  label: string,
  kind: "input" | "button" | "textarea" = "input",
) {
  // The panel's labels render the required "*" as a nested <span>, so
  // exact-text matching fails; anchor a regex at the label start
  // (label given WITHOUT the trailing " *").
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return page
    .locator("label", { hasText: new RegExp(`^${escaped}`) })
    .locator(`xpath=following::${kind}[1]`);
}

export async function trackGuest(orderNumber: string, email: string): Promise<TrackResult> {
  const result = await apiJson("/api/storefront/track-guest", {
    method: "POST",
    body: JSON.stringify({ orderNumber, email }),
  });
  return { ...result, json: result.json as { status?: string } | null };
}
