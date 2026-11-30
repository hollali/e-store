import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { coupons } from "@/lib/schema";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  const items = await db.select().from(coupons).orderBy(desc(coupons.createdAt)).limit(100);
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code || !/^[A-Z0-9_-]{2,40}$/.test(code)) {
    return NextResponse.json({ error: "Use 2–40 letters, numbers, _ or -" }, { status: 400 });
  }
  const type = body?.type;
  if (type !== "percent" && type !== "fixed") {
    return NextResponse.json({ error: "Invalid coupon type" }, { status: 400 });
  }
  const value = Number(body?.value);
  if (!Number.isFinite(value) || value <= 0 || (type === "percent" && value > 100)) {
    return NextResponse.json({ error: "Invalid coupon value" }, { status: 400 });
  }
  const minOrder = body?.minOrder === undefined || body?.minOrder === "" ? 0 : Number(body.minOrder);
  if (!Number.isFinite(minOrder) || minOrder < 0) {
    return NextResponse.json({ error: "Invalid minimum order" }, { status: 400 });
  }
  const maxUses =
    body?.maxUses === undefined || body?.maxUses === null || body?.maxUses === ""
      ? null
      : Number(body.maxUses);
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) {
    return NextResponse.json({ error: "Invalid usage limit" }, { status: 400 });
  }
  const expiresAt = body?.expiresAt ? new Date(body.expiresAt) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 });
  }

  try {
    const created = await db
      .insert(coupons)
      .values({
        id: crypto.randomUUID(),
        code,
        type,
        value: String(value),
        minOrder: String(minOrder),
        maxUses,
        expiresAt,
        active: true,
      })
      .returning();
    return NextResponse.json(created[0], { status: 201 });
  } catch (e: any) {
    if (e?.code === "23505" || String(e?.message ?? "").includes("unique")) {
      return NextResponse.json({ error: "That code already exists" }, { status: 409 });
    }
    throw e;
  }
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const id = body?.id;
  const active = body?.active;
  if (typeof id !== "string" || typeof active !== "boolean") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const updated = await db
    .update(coupons)
    .set({ active })
    .where(eq(coupons.id, id))
    .returning();
  if (!updated[0]) return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  return NextResponse.json(updated[0]);
}
