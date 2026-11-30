import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { orders } from "@/lib/schema";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin";
import { ORDER_STATUSES, normalizeStatus } from "@/lib/orderStatus";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  const items = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(200);

  return NextResponse.json(items);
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
  const rawStatus = body?.status;
  const rawTracking = body?.trackingNumber;

  if (typeof id !== "string" || id.length === 0 || id.length > 200) {
    return NextResponse.json({ error: "Invalid order id" }, { status: 400 });
  }
  if (typeof rawStatus !== "string" || !ORDER_STATUSES.includes(rawStatus as any)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  if (rawTracking !== undefined && rawTracking !== null && typeof rawTracking !== "string") {
    return NextResponse.json({ error: "Invalid tracking number" }, { status: 400 });
  }

  const existing = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  if (existing.length === 0) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const status = normalizeStatus(rawStatus);
  const updated = await db
    .update(orders)
    .set({
      status,
      trackingNumber:
        status === "shipped" || status === "delivered"
          ? typeof rawTracking === "string"
            ? rawTracking.trim().slice(0, 120) || null
            : null
          : null,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  return NextResponse.json(updated[0]);
}
