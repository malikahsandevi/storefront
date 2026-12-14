// The storefront's one door to the platform backend. Every page —
// server-rendered catalog pages and client account/cart pages alike —
// reads through here, so the API base and payload shapes live in one
// place. All data is the store's REAL catalog: nothing is invented
// client-side.

import { convertForDisplay } from "./currency";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://ecommerce-backend-eta-one.vercel.app"
).replace(/\/+$/, "");

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100"
).replace(/\/+$/, "");

export interface PaletteColors {
  primary: string;
  secondary: string;
  text: string;
  background: string;
}

/** The theme the admin keeps (Settings → Appearance), served by the
 *  public config: the palette id, the resolved mode, and the palette's
 *  own colour values. The storefront's CSS variables are driven by
 *  these values — the frontend keeps no colour copy of its own. */
export interface StoreAppearance {
  palette: string;
  mode: "dark" | "light" | "system";
  colors: PaletteColors;
  colorsDark: PaletteColors;
  colorsLight: PaletteColors;
}

export interface StoreConfig {
  storeName: string;
  /** Owner-set display-currency rates (Settings → General). */
  exchangeRates?: { code: string; rate: number }[];
  tagline: string;
  footerText?: string;
  logo: string;
  favicon: string;
  currency: string;
  timeZone: string;
  contactEmail: string;
  phone: string;
  /** Dedicated WhatsApp number for chat links (Phase A) — separate
   *  from the voice phone number; "" when the store has none. */
  whatsapp: string;
  /** Free-text opening hours line; "" when unset. */
  workingHours: string;
  /** Social profile URLs; each "" when unset. */
  socials: { facebook: string; instagram: string; tiktok: string };
  /** The store's business address; every part "" when unset. */
  address: {
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  paymentMethods: { name: string; description: string }[];
  /** True when the shop's Stripe entry is active with a secret key —
   *  the "Stripe" payment method then takes card payment. */
  stripePayAvailable: boolean;
  /** The Stripe publishable key (public by design) for mounting
   *  the embedded Payment Element at checkout; "" when the
   *  gateway is not configured. */
  stripePublishableKey: string;
  appearance: StoreAppearance;
  /** Settings → Page Management: announcement, promos, home layout. */
  pageManagement: PageManagement;
}

export interface PromoBanner {
  id: string; template: string; title: string; subtitle: string;
  ctaText: string; ctaLink: string; placement: string;
}
export interface PageManagement {
  announcement: { enabled: boolean; mode: string; text: string; link: string; style: string };
  promos: PromoBanner[];
  sections: { id: string; enabled: boolean; order: number }[];
  hero: { title: string; subtitle: string; ctaText: string; ctaLink: string };
  newsletter: { enabled: boolean; title: string; text: string };
  dealsTitle: string;
}
export const FALLBACK_PAGE_MANAGEMENT: PageManagement = {
  announcement: { enabled: true, mode: "auto", text: "", link: "", style: "primary" },
  promos: [], sections: [],
  hero: { title: "", subtitle: "", ctaText: "", ctaLink: "" },
  newsletter: { enabled: true, title: "", text: "" },
  dealsTitle: "",
};

export interface ProductImage {
  url: string;
  alt: string;
  isMain: boolean;
}

export interface CatalogProduct {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  image: string;
  images: ProductImage[];
  category: { _id: string; name: string; slug: string } | null;
  brand: { _id: string; name: string; slug: string; logo?: string } | null;
  variants: { name: string; options: string[] }[];
  /** The sellable combinations (Phase 10): each owns its price/stock,
   *  keyed by its label ("Size: M, Color: Red"). Empty for simple
   *  products — every variant surface keys off this being non-empty. */
  variantItems: {
    label: string;
    selections: { name: string; option: string }[];
    sku: string;
    price: number;
    stock: number;
  }[];
  attributes: { name: string; value: string }[];
  tags: string[];
  averageRating: number;
  reviewCount: number;
  metaTitle: string;
  metaDescription: string;
  createdAt: string;
}

export interface CatalogCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  parent: { _id: string; name: string; slug: string } | null;
  alsoParents?: string[];
  productsCount: number;
}

export interface ProductReview {
  _id: string;
  rating: number;
  title: string;
  content: string;
  createdAt: string;
  /** The store's public reply to this review (Phase 8), or null when
   *  the store has not replied. Only approved reviews are served, so
   *  a reply never appears before its review does. */
  reply: { text: string; repliedAt: string | null; updatedAt: string | null } | null;
  author: { name: string; avatar: string };
}

export interface ShippingOptionSet {
  configured: boolean;
  methods: { id: string; name: string; charge: number; freeAbove: number | null; estimatedDays: string }[];
  deliveryOptions: { id: string; name: string; chargeAdjustment: number; isPickup: boolean }[];
  defaultMethodId: string;
  defaultDeliveryOptionId: string;
}

export interface Quote {
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  coupon: { code: string; discount: number; freeShipping?: boolean } | null;
  shipping: {
    methodId: string;
    methodName: string;
    deliveryOptionId: string;
    deliveryOptionName: string;
    zoneName: string;
    freeApplied: boolean;
  } | null;
}

export interface PlacedOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  /** Backend-computed: this order can still be paid online right now
   *  (unpaid, live, card method, gateway configured). */
  canPayOnline?: boolean;
  subtotal: number;
  discount: number;
  shippingCost: number;
  shippingMethodName?: string;
  deliveryOptionName?: string;
  total: number;
  items: { name: string; price: number; quantity: number; image: string; variant?: string }[];
  createdAt: string;
}

export interface TrackedOrder extends PlacedOrder {
  city: string;
  country: string;
  shipment: {
    courierId: string;
    courierName: string;
    trackingNumber: string;
    shippedAt: string | null;
    deliveredAt: string | null;
    trackingUrl: string;
  };
}

/** Guest order tracking (Phase A): POST /api/storefront/track-guest
 *  answers with the public, minimised view of an order — status
 *  timeline, item names/quantities, totals and the courier details,
 *  with the phone masked. No prices per item, no address. */
export interface GuestTrackedOrder {
  orderNumber: string;
  status: string;
  timeline: { status: string; at: string }[];
  items: { name: string; quantity: number }[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  shippingCarrier: string;
  trackingNumber: string;
  trackingUrl: string;
  phoneMasked: string;
  city: string;
}

export interface CustomerAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar: string;
  role: string;
  addresses: CustomerAddress[];
  createdAt: string;
  cart: { product: CatalogProduct; quantity: number; variant?: string }[];
  wishlist: CatalogProduct[];
}

/** One of the signed-in customer's own reviews (every status),
 *  shaped by GET /api/storefront/me/reviews. */
export interface MyReview {
  _id: string;
  rating: number;
  title: string;
  content: string;
  status: string;
  createdAt: string;
  product: { name: string; slug: string; image: string };
}

export interface MyOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  /** Backend-computed: this order can still be paid online right now
   *  (unpaid, live, card method, gateway configured). */
  canPayOnline?: boolean;
  items: { name: string; price: number; quantity: number; image: string; variant?: string }[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  shippingMethodName?: string;
  deliveryOptionName?: string;
  total: number;
  shippingAddress: CustomerAddress | null;
  createdAt: string;
  shipment: TrackedOrder["shipment"];
}

/** Returns / RMA (Phase 11) — mirrors backend models/Return.js. */
export interface MyReturn {
  _id: string;
  code?: string;
  orderNumber: string;
  status: "requested" | "approved" | "received" | "completed" | "rejected" | "cancelled" | string;
  reason: string;
  note?: string;
  adminNote?: string;
  items: { name: string; variant?: string; price: number; quantity: number }[];
  refundAmount: number;
  refundMethod?: "" | "internal" | "stripe" | "stripe-manual" | "none" | string;
  refundNote?: string;
  createdAt?: string;
}

export interface OrderReturnsInfo {
  returns: MyReturn[];
  returnable: boolean;
  returnMessage: string;
  windowDays: number;
  deadline: string | null;
  reasons: string[];
  lines: { lineIndex: number; name: string; variant: string; price: number; ordered: number; alreadyReturned: number; remaining: number }[];
}

/** Brand-neutral fallback theme (the Marketplace orange set —
 *  the Phase B default the store ships with) — used only when
 *  the config cannot be reached. */
export const FALLBACK_APPEARANCE: StoreAppearance = {
  palette: "sunset-orange",
  mode: "dark",
  colors: { primary: "#ea580c", secondary: "#334155", text: "#f3f4f6", background: "#0b0f19" },
  colorsDark: { primary: "#ea580c", secondary: "#334155", text: "#f3f4f6", background: "#0b0f19" },
  colorsLight: { primary: "#ea580c", secondary: "#334155", text: "#111827", background: "#ffffff" },
};

export const FALLBACK_CONFIG: StoreConfig = {
  storeName: "",
  tagline: "",
  footerText: "",
  logo: "",
  favicon: "",
  currency: "PKR",
  timeZone: "Asia/Karachi",
  contactEmail: "",
  phone: "",
  whatsapp: "",
  workingHours: "",
  socials: { facebook: "", instagram: "", tiktok: "" },
  address: { addressLine1: "", addressLine2: "", city: "", state: "", postalCode: "", country: "" },
  paymentMethods: [],
  stripePayAvailable: false,
  stripePublishableKey: "",
  appearance: FALLBACK_APPEARANCE,
  pageManagement: FALLBACK_PAGE_MANAGEMENT,
};

/** The store's display name: the admin panel's value wins; the env
 *  fallback covers a store whose name is not set in the panel yet. */
export function storeDisplayName(config: StoreConfig): string {
  return config.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Store";
}

export function formatMoney(amount: number, currency = "PKR"): string {
  // Display-currency conversion: when the shopper picked another
  // currency, amounts in the store currency render converted.
  // Server rendering has no selection, so it stays in the store
  // currency and the client re-renders after mount.
  const converted =
    typeof window !== "undefined"
      ? convertForDisplay(Number(amount) || 0, currency || "PKR")
      : { amount: Number(amount) || 0, currency: currency || "PKR" };
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: converted.currency,
      // Explicit fraction digits: the currency DEFAULT differs
      // between Node's ICU ("PKR 1,999.00") and Chromium's
      // ("PKR 1,999"), which broke hydration on server-rendered
      // prices. Whole amounts now render identically everywhere;
      // fractional amounts keep up to two digits.
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(converted.amount);
  } catch {
    return `${converted.currency} ${converted.amount.toFixed(2)}`;
  }
}

export function discountPercent(product: CatalogProduct): number | null {
  if (!product.comparePrice || product.comparePrice <= product.price) return null;
  return Math.round((1 - product.price / product.comparePrice) * 100);
}

// ── Server-side reads (ISR: revalidated every minute) ──────────────
async function serverGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

export async function fetchStoreConfig(): Promise<StoreConfig> {
  try {
    // Theme/config must NEVER be stale: the admin-set palette is
    // what the first paint ships (Ahsan 2026-12-12 — no orange
    // flash before the set theme). No ISR cache for config.
    const res = await fetch(`${API_URL}/api/storefront/config`, { cache: "no-store" });
    if (!res.ok) throw new Error(`API ${res.status} for config`);
    const config = (await res.json()) as StoreConfig;
    return {
      ...FALLBACK_CONFIG,
      ...config,
      socials: { ...FALLBACK_CONFIG.socials, ...(config.socials || {}) },
      address: { ...FALLBACK_CONFIG.address, ...(config.address || {}) },
      appearance: config.appearance || FALLBACK_APPEARANCE,
      pageManagement: config.pageManagement || FALLBACK_PAGE_MANAGEMENT,
    };
  } catch {
    return FALLBACK_CONFIG;
  }
}

export async function fetchCategories(): Promise<CatalogCategory[]> {
  try {
    return await serverGet<CatalogCategory[]>("/api/storefront/categories");
  } catch {
    return [];
  }
}

export interface ProductQuery {
  category?: string;
  brand?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function fetchProducts(
  query: ProductQuery = {},
): Promise<{ products: CatalogProduct[]; total: number; page: number; pages: number }> {
  const params = new URLSearchParams();
  if (query.category) params.set("category", query.category);
  if (query.brand) params.set("brand", query.brand);
  if (query.search) params.set("search", query.search);
  if (query.minPrice) params.set("minPrice", query.minPrice);
  if (query.maxPrice) params.set("maxPrice", query.maxPrice);
  if (query.sort) params.set("sort", query.sort);
  if (query.page) params.set("page", String(query.page));
  params.set("limit", String(query.limit || 24));
  try {
    return await serverGet(`/api/storefront/products?${params.toString()}`);
  } catch {
    return { products: [], total: 0, page: 1, pages: 0 };
  }
}

export async function fetchProductBySlug(slug: string): Promise<CatalogProduct | null> {
  try {
    const res = await fetch(`${API_URL}/api/storefront/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as CatalogProduct;
  } catch {
    return null;
  }
}

export async function fetchShippingOptions(): Promise<ShippingOptionSet | null> {
  try {
    return await serverGet<ShippingOptionSet>("/api/storefront/shipping-options");
  } catch {
    return null;
  }
}

/** The store's WhatsApp chat link for a configured phone number,
 *  or null when the number is missing or too short to be real —
 *  wa.me takes digits only, in international format. */
export function whatsAppUrl(phone: string): string | null {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 7 ? `https://wa.me/${digits}` : null;
}

/** The store's business address as display lines (street lines,
 *  then city/state/postal, then country) — empty when no part of
 *  the address is set, so callers can hide the block entirely. */
export function storeAddressLines(config: StoreConfig): string[] {
  const address = config.address;
  if (!address) return [];
  const locality = [address.city, address.state, address.postalCode]
    .map((part) => (part || "").trim())
    .filter(Boolean)
    .join(", ");
  return [address.addressLine1, address.addressLine2, locality, address.country]
    .map((line) => (line || "").trim())
    .filter(Boolean);
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  try {
    return await serverGet<ProductReview[]>(`/api/storefront/products/${productId}/reviews`);
  } catch {
    return [];
  }
}

// ── Client-side calls (cart, checkout, account) ────────────────────
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** A coupon offer the storefront may show (coupon distribution
 *  setup): public offers come from GET /api/storefront/offers; a
 *  signed-in customer's list (GET /api/storefront/me/offers) adds
 *  their granted welcome coupon, marked `welcome`. */
export interface StoreOffer {
  code: string;
  description: string;
  discountType: "percentage" | "fixed" | "free_shipping" | string;
  discountValue: number;
  minPurchaseAmount: number;
  /** Phase 7 conditions (served by the offers endpoints): the
   *  minimum order amount (null = none) and first-order-only. */
  minOrderAmount?: number | null;
  firstOrderOnly?: boolean;
  validUntil: string | null;
  welcome?: boolean;
}

export async function apiCall<T>(
  method: string,
  path: string,
  body?: unknown,
  token?: string | null,
): Promise<T> {
  // Every call carries a hard timeout: a stalled connection must
  // never leave a caller waiting forever. The load-time session
  // validation in lib/store.tsx rides on this — without the abort,
  // a hung /me request kept `ready` false indefinitely and every
  // auth-gated area (review form, account, tracking) sat on its
  // "Loading…" state for good. An abort surfaces as a plain
  // network error, which callers already treat as transient.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message: unknown }).message)
        : "Something went wrong. Please try again.";
    throw new ApiError(res.status, message);
  }
  return payload as T;
}
