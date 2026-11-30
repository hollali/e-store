import { coupons } from "@/lib/schema";
import { eq } from "drizzle-orm";

export type CouponResult = {
  code: string;
  discount: number;
  couponId: string;
};

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function validateCoupon(
  db: any,
  rawCode: unknown,
  subtotal: number,
): Promise<CouponResult | { error: string }> {
  if (typeof rawCode !== "string") return { error: "Invalid coupon code" };
  const code = rawCode.trim().toUpperCase();
  if (!code || code.length > 40 || !/^[A-Z0-9_-]+$/.test(code)) {
    return { error: "Invalid coupon code" };
  }
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return { error: "Invalid order total" };
  }

  const rows = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  const coupon = rows[0];
  if (!coupon || !coupon.active) return { error: "Coupon not found" };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { error: "Coupon has expired" };
  }
  if (coupon.maxUses !== null && Number(coupon.usedCount) >= Number(coupon.maxUses)) {
    return { error: "Coupon has reached its limit" };
  }

  const minimum = Number(coupon.minOrder || 0);
  if (subtotal < minimum) {
    return { error: `Minimum order is GH₵ ${minimum.toFixed(2)}` };
  }

  const rawValue = Number(coupon.value);
  if (!Number.isFinite(rawValue) || rawValue < 0) {
    return { error: "Coupon is misconfigured" };
  }
  const discount =
    coupon.type === "percent"
      ? round((subtotal * rawValue) / 100)
      : round(Math.min(rawValue, subtotal));

  return { code, discount, couponId: coupon.id };
}
