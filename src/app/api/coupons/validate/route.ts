import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { validateCoupon } from "@/lib/coupons";

const buckets = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((time) => time > now - 60_000);
  hits.push(now);
  buckets.set(key, hits);
  return hits.length > 20;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const subtotal = Number(body?.subtotal);
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return NextResponse.json({ error: "Invalid subtotal" }, { status: 400 });
  }

  const result = await validateCoupon(db, body?.code, subtotal);
  if ("error" in result) {
    return NextResponse.json(result, { status: 400 });
  }

  return NextResponse.json({ code: result.code, discount: result.discount });
}
