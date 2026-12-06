// E2E seed — self-contained copy of the Phase C seed (same data the
// backend Jest suites use): PKR, COD only, Standard Delivery Rs 250 /
// free above Rs 5,000, Super Admin + customers, catalogue + coupons.
// Parameterized by PC_MONGO_URI + PC_IDS_FILE; backend modules are
// loaded from E2E_BACKEND_DIR (the platform repo's backend folder).
import { createRequire } from "module";
import fs from "fs";
const BE = process.env.E2E_BACKEND_DIR;
if (!BE) { console.error("E2E_BACKEND_DIR is not set"); process.exit(1); }
const require = createRequire(`${BE}/x.js`);
const mongoose = require("mongoose");
const Product = require(`${BE}/models/Product`);
const Category = require(`${BE}/models/Category`);
const Brand = require(`${BE}/models/Brand`);
const Setting = require(`${BE}/models/Setting`);
const User = require(`${BE}/models/User`);
const Coupon = require(`${BE}/models/Coupon`);
const RolePermission = require(`${BE}/models/RolePermission`);

await mongoose.connect(process.env.PC_MONGO_URI);
await mongoose.connection.dropDatabase();

const ids = { password: "PhaseC123!" };

await RolePermission.create({ key: "matrix", customRoles: [], matrix: {} });

const sa = await User.create({
  username: "phasecsa", email: "sa@phasec.test", password: ids.password,
  firstName: "Phase", lastName: "Admin", role: "Super Admin", isVerified: true,
});
ids.sa = String(sa._id);

const mkCustomer = async (name, email) => User.create({
  username: email.split("@")[0], email, password: ids.password,
  firstName: name, lastName: "Customer", role: "Customer", isVerified: true,
});
const custA = await mkCustomer("Amina", "amina@phasec.test");
const custB = await mkCustomer("Bilal", "bilal@phasec.test");
ids.custA = String(custA._id); ids.custB = String(custB._id);
ids.custAEmail = "amina@phasec.test"; ids.custBEmail = "bilal@phasec.test"; ids.saEmail = "sa@phasec.test";

const main = await Category.create({ name: "Grocery", slug: "grocery", isActive: true, description: "Main category." });
const sub = await Category.create({ name: "Rice & Grains", slug: "rice-grains", isActive: true, parent: main._id, description: "Sub category." });
const brand = await Brand.create({ name: "Acme", slug: "acme", isActive: true, description: "Brand." });
ids.mainCategory = String(main._id); ids.subCategory = String(sub._id); ids.brand = String(brand._id);

const mk = (name, slug, sku, price, stock, extra = {}) =>
  Product.create({ name, slug, sku, description: `${name} description.`, category: sub._id, brand: brand._id, price, costPrice: 100, stock, status: "published", ...extra });
const p1 = await mk("Basmati Rice 5kg", "basmati-rice-5kg", "PC-001", 4999, 20, { lowStockThreshold: 5, compareAtPrice: 5999 });
const p2 = await mk("Cooking Oil 1L", "cooking-oil-1l", "PC-002", 5999, 10, { lowStockThreshold: 2 });
const pLast = await mk("Last One Tea", "last-one-tea", "PC-004", 999, 1, { lowStockThreshold: 0 });
ids.p1 = String(p1._id); ids.p2 = String(p2._id); ids.pLast = String(pLast._id);
ids.p1Slug = "basmati-rice-5kg";

const V = { validFrom: new Date("2026-01-01"), validUntil: new Date("2027-12-31") };
const c = (body) => Coupon.create(body);
await c({ code: "PUBLIC10", description: "10% off", discountType: "percentage", discountValue: 10, isActive: true, showOnStorefront: true, ...V });
await c({ code: "MIN10000", description: "Rs 1,500 off orders Rs 10,000+", discountType: "fixed", discountValue: 1500, minOrderAmount: 10000, isActive: true, ...V });

await Setting.create({
  general: {
    storeName: "Ahsan Mart", currency: "PKR", timeZone: "Asia/Karachi", returnWindowDays: 14,
    email: "care@phasec.test", phone: "+92 300 0000000", whatsapp: "+92 300 0000000",
    workingHours: "Mon–Sat, 9am–9pm",
  },
  paymentMethods: [{ name: "Cash on Delivery", description: "Pay when your order arrives", enabled: true }],
  paymentGateways: { stripeEnabled: false, paypalEnabled: false },
  shipping: {
    deliveryInitialized: true,
    methods: [
      { id: "std", name: "Standard Delivery", charge: 250, freeAbove: 5000, estimatedDays: "3-5 days", isActive: true },
      { id: "exp", name: "Express Delivery", charge: 600, freeAbove: null, estimatedDays: "1-2 days", isActive: true },
    ],
    defaultMethodId: "std",
    deliveryOptions: [
      { id: "home-delivery", name: "Home Delivery", chargeAdjustment: 0, isPickup: false, isActive: true },
      { id: "store-pickup", name: "Store Pickup", chargeAdjustment: 0, isPickup: true, isActive: true },
    ],
    defaultDeliveryOptionId: "home-delivery",
    deliveryZones: [{ id: "lhr", name: "Lahore Zone", cities: ["Lahore"], chargeOverride: 200 }],
    couriersInitialized: true,
    couriers: [],
    defaultCourierId: "",
    autoAssignCourier: false,
    codPaidOnDelivery: true,
  },
  integrations: [],
});

fs.writeFileSync(process.env.PC_IDS_FILE, JSON.stringify(ids, null, 2));
console.log("seeded e2e:", process.env.PC_IDS_FILE);
await mongoose.disconnect();
