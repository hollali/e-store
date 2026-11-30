import { pgTable, text, integer, decimal, timestamp, index, uniqueIndex, check, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const cartItems = pgTable("cart_items", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  productId: text("product_id").notNull(),
  name: text("name").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("GHS"),
  image: text("image"),
  quantity: integer("quantity").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => [
  index("cart_items_user_idx").on(t.userId),
  uniqueIndex("cart_items_user_product_uq").on(t.userId, t.productId),
  check("cart_items_qty_chk", sql`${t.quantity} >= 1 AND ${t.quantity} <= 99`),
]);

export const wishlistItems = pgTable("wishlist_items", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  productId: text("product_id").notNull(),
  name: text("name").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  image: text("image"),
  slug: text("slug"),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => [
  index("wishlist_items_user_idx").on(t.userId),
  uniqueIndex("wishlist_items_user_product_uq").on(t.userId, t.productId),
]);

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  productId: text("product_id").notNull(),
  rating: integer("rating").notNull(),
  title: text("title"),
  body: text("body"),
  verified: boolean("verified").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => [
  index("reviews_product_idx").on(t.productId),
  index("reviews_user_idx").on(t.userId),
  uniqueIndex("reviews_user_product_uq").on(t.userId, t.productId),
  check("reviews_rating_chk", sql`${t.rating} >= 1 AND ${t.rating} <= 5`),
]);

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  orderRef: text("order_ref").notNull().unique(),
  status: text("status").default("paid"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  items: text("items").notNull(),
  email: text("email"),
  customerName: text("customer_name"),
  phone: text("phone"),
  shippingAddress: text("shipping_address"),
  trackingNumber: text("tracking_number"),
  couponCode: text("coupon_code"),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  index("orders_user_idx").on(t.userId),
  index("orders_created_idx").on(t.createdAt),
]);

export const coupons = pgTable("coupons", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  type: text("type").notNull(),
  value: decimal("value", { precision: 10, scale: 2 }).notNull(),
  minOrder: decimal("min_order", { precision: 10, scale: 2 }).default("0").notNull(),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").default(0).notNull(),
  expiresAt: timestamp("expires_at"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => [
  uniqueIndex("coupons_code_uq").on(t.code),
  check("coupons_type_chk", sql`${t.type} IN ('percent', 'fixed')`),
  check("coupons_value_chk", sql`${t.value} >= 0`),
]);

export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey(),
  phone: text("phone"),
  addressLine1: text("address_line1"),
  addressLine2: text("address_line2"),
  city: text("city"),
  region: text("region"),
  postalCode: text("postal_code"),
  country: text("country"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
