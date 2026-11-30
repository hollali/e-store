import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { orders, coupons } from "@/lib/schema";
import { eq, desc, sql } from "drizzle-orm";
import { client, writeClient } from "@/lib/sanity";
import { validateCoupon } from "@/lib/coupons";

function generateId() {
  return crypto.randomUUID();
}

async function safeJson(req: Request) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

function isValidEmail(email: unknown): boolean {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

const SIZE_SUFFIX = /-(XS|S|M|L|XL)$/;
const SIZES = ["XS", "S", "M", "L", "XL"];

type CatalogEntry = {
  price: number;
  docId: string;
  variants: { size: string; stock: number }[];
};

async function getCatalog(ids: string[]): Promise<Map<string, CatalogEntry>> {
  const candidates = new Set<string>();
  for (const id of ids) {
    candidates.add(id);
    const base = id.replace(SIZE_SUFFIX, "");
    if (base !== id) candidates.add(base);
  }
  const keys = Array.from(candidates).filter((id) => id.length > 0 && id.length <= 200).slice(0, 100);
  if (keys.length === 0) return new Map();

  const products = await client.withConfig({ useCdn: false }).fetch(
    `*[_type == "product" && (_id in $ids || price_id in $ids || slug.current in $ids)]{_id, "slug": slug.current, price_id, price, variants[]{size,stock}}`,
    { ids: keys },
  );

  const catalog = new Map<string, CatalogEntry>();
  for (const product of products) {
    const price = Number(product?.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    const variants = Array.isArray(product.variants)
      ? product.variants
          .filter((variant: any) => typeof variant?.size === "string" && Number.isFinite(Number(variant?.stock)))
          .map((variant: any) => ({ size: String(variant.size), stock: Number(variant.stock) }))
      : [];
    const entry: CatalogEntry = { price, docId: String(product._id), variants };
    const productKeys = [product._id, product.price_id, product.slug].filter(
      (key): key is string => typeof key === "string" && key.length > 0,
    );
    for (const key of productKeys) {
      catalog.set(key, entry);
      for (const size of SIZES) catalog.set(`${key}-${size}`, entry);
      for (const variant of variants) catalog.set(`${key}-${variant.size}`, entry);
    }
  }
  return catalog;
}

function resolveSize(id: string, entry: CatalogEntry): string | null {
  const match = id.match(SIZE_SUFFIX);
  if (match) return match[1];
  if (entry.variants.length === 1) return entry.variants[0].size;
  return null;
}

async function decrementStock(entry: CatalogEntry, size: string | null, quantity: number) {
  if (!writeClient || entry.variants.length === 0 || !size) return;
  const index = entry.variants.findIndex((variant) => variant.size === size);
  if (index < 0) return;
  await writeClient
    .patch(entry.docId)
    .dec({ [`variants[${index}].stock`]: quantity })
    .commit();
}

async function verifyPaystackPayment(reference: string, expectedAmountPesewas: number): Promise<{ ok: boolean; error?: string; customerEmail?: string | null }> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "Payment verification not configured" };
    }
    return { ok: true, customerEmail: null }; // dev fallback: no secret configured, skip verification
  }
  try {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: "Payment verification failed" };
    const data = await res.json();
    if (data?.status !== true || data?.data?.status !== "success") {
      return { ok: false, error: "Payment not successful" };
    }
    if (data.data.currency !== "GHS") return { ok: false, error: "Wrong currency" };
    if (Number(data.data.amount) !== expectedAmountPesewas) {
      return { ok: false, error: "Amount mismatch" };
    }
    const customerEmail =
      (typeof data?.data?.customer?.email === "string" && data.data.customer.email) ||
      (typeof data?.data?.customer_email === "string" && data.data.customer_email) ||
      null;
    return { ok: true, customerEmail };
  } catch {
    return { ok: false, error: "Payment verification failed" };
  }
}

export async function GET() {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  const items = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(50);
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const sessionEmail = (session?.user as any)?.email;
  if (typeof sessionEmail !== "string" || !isValidEmail(sessionEmail)) {
    return NextResponse.json({ error: "Account email required" }, { status: 401 });
  }
  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  const body = await safeJson(req);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const { orderRef, total, items, email: bodyEmail, customerName, phone, shippingAddress } = body;

  if (typeof orderRef !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(orderRef)) {
    return NextResponse.json({ error: "Invalid orderRef" }, { status: 400 });
  }
  const totalNum = Number(total);
  if (!Number.isFinite(totalNum) || totalNum <= 0 || totalNum > 1000000) {
    return NextResponse.json({ error: "Invalid total" }, { status: 400 });
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return NextResponse.json({ error: "Invalid items" }, { status: 400 });
  }
  let recomputed = 0;
  for (const item of items) {
    if (!item || typeof item !== "object") {
      return NextResponse.json({ error: "Invalid item" }, { status: 400 });
    }
    const price = Number(item.price);
    const qty = Number(item.quantity);
    if (typeof item.id !== "string" || item.id.length === 0 || item.id.length > 200) {
      return NextResponse.json({ error: "Invalid item id" }, { status: 400 });
    }
    if (typeof item.name !== "string" || item.name.trim().length === 0 || item.name.length > 200) {
      return NextResponse.json({ error: "Invalid item name" }, { status: 400 });
    }
    if (!Number.isFinite(price) || price < 0 || price > 1000000) {
      return NextResponse.json({ error: "Invalid item price" }, { status: 400 });
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      return NextResponse.json({ error: "Invalid item quantity" }, { status: 400 });
    }
    recomputed += price * qty;
  }
  let discount = 0;
  let appliedCouponId: string | null = null;
  let normalizedCouponCode: string | null = null;
  if (body?.couponCode !== undefined && body?.couponCode !== null && body?.couponCode !== "") {
    const result = await validateCoupon(db, body.couponCode, recomputed);
    if ("error" in result) {
      return NextResponse.json(result, { status: 400 });
    }
    discount = result.discount;
    appliedCouponId = result.couponId;
    normalizedCouponCode = result.code;
  }
  const finalTotal = Math.round((recomputed - discount) * 100) / 100;
  if (Math.abs(finalTotal - totalNum) > 0.01) {
    return NextResponse.json({ error: "Total does not match items and discount" }, { status: 400 });
  }

  let catalog: Map<string, CatalogEntry>;
  try {
    catalog = await getCatalog(items.map((item: any) => item.id));
  } catch {
    return NextResponse.json({ error: "Could not validate product prices" }, { status: 503 });
  }
  const stockUpdates: { entry: CatalogEntry; size: string | null; quantity: number }[] = [];
  for (const item of items) {
    const entry = catalog.get(item.id);
    if (!entry) {
      return NextResponse.json({ error: "Order contains an unknown product" }, { status: 400 });
    }
    if (Math.abs(entry.price - Number(item.price)) > 0.01) {
      return NextResponse.json(
        { error: "A product price has changed. Please refresh your cart and try again." },
        { status: 409 },
      );
    }
    if (entry.variants.length > 0) {
      const size = resolveSize(item.id, entry);
      const variant = size ? entry.variants.find((option) => option.size === size) : undefined;
      if (!variant) {
        return NextResponse.json({ error: "Please choose an available size" }, { status: 409 });
      }
      const available = Number(variant.stock);
      if (available < Number(item.quantity)) {
        return NextResponse.json(
          { error: `Only ${available} left in ${variant.size}. Please update your cart.` },
          { status: 409 },
        );
      }
      stockUpdates.push({ entry, size, quantity: Number(item.quantity) });
    }
  }

  if (bodyEmail !== undefined && bodyEmail !== null && bodyEmail !== sessionEmail) {
    return NextResponse.json({ error: "Email mismatch" }, { status: 400 });
  }
  const email = sessionEmail;
  const safeCustomerName =
    typeof customerName === "string"
      ? customerName.trim().slice(0, 120)
      : typeof (session?.user as any)?.name === "string"
        ? String((session?.user as any).name).trim().slice(0, 120)
        : null;
  const safePhone = typeof phone === "string" ? phone.trim().slice(0, 40) : null;
  const safeShippingAddress = typeof shippingAddress === "string" ? shippingAddress.trim().slice(0, 500) : null;

  const verification = await verifyPaystackPayment(orderRef, Math.round(finalTotal * 100));
  if (!verification.ok) {
    return NextResponse.json({ error: verification.error ?? "Payment verification failed" }, { status: 402 });
  }
  if (verification.customerEmail && verification.customerEmail.toLowerCase() !== email.toLowerCase()) {
    return NextResponse.json({ error: "Payment email mismatch" }, { status: 402 });
  }

  try {
    const created = await db
      .insert(orders)
      .values({
        id: generateId(),
        userId,
        orderRef,
        status: "paid",
        total: String(finalTotal),
        discount: String(discount),
        couponCode: normalizedCouponCode,
        items: JSON.stringify(items),
        email,
        customerName: safeCustomerName,
        phone: safePhone,
        shippingAddress: safeShippingAddress,
      })
      .returning();
    if (appliedCouponId) {
      await db
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(eq(coupons.id, appliedCouponId));
    }
    await Promise.all(
      stockUpdates.map((update) =>
        decrementStock(update.entry, update.size, update.quantity).catch(() => undefined),
      ),
    );
    return NextResponse.json(created[0], { status: 201 });
  } catch (e: any) {
    // Unique violation on orderRef -> idempotency: already recorded
    if (e?.code === "23505" || String(e?.message ?? "").includes("unique")) {
      return NextResponse.json({ error: "Duplicate order" }, { status: 409 });
    }
    throw e;
  }
}
