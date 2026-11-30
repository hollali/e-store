import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { orders } from "@/lib/schema";
import { and, eq } from "drizzle-orm";

export async function GET(_req: Request, { params }: { params: { ref: string } }) {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ref = params?.ref;
  if (typeof ref !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(ref)) {
    return NextResponse.json({ error: "Invalid order reference" }, { status: 400 });
  }

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  const items = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.orderRef, ref)))
    .limit(1);

  if (items.length === 0) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(items[0]);
}
