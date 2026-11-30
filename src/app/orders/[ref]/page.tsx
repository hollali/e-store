"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Package } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { formatGHS } from "@/lib/utils";
import { ORDER_STATUSES, normalizeStatus, statusLabel, statusStyles } from "@/lib/orderStatus";
import { whatsappLink, STORE_WHATSAPP } from "@/lib/whatsapp";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  orderRef: string;
  total: string;
  items: string;
  status: string;
  trackingNumber: string | null;
  createdAt: string;
  updatedAt?: string;
  customerName: string | null;
  phone: string | null;
  shippingAddress: string | null;
}

export default function OrderDetailPage({ params }: { params: { ref: string } }) {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.push("/sign-in");
      return;
    }
    fetch(`/api/orders/${encodeURIComponent(params.ref)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then(setOrder)
      .catch(() => setError("We could not find that order."))
      .finally(() => setLoading(false));
  }, [isPending, session?.user, params.ref, router]);

  if (loading || isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
        <div className="mt-8 h-64 animate-pulse rounded-xl bg-muted" />
        <span className="sr-only">Loading order…</span>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="font-serif text-2xl text-foreground">{error || "Order not found"}</p>
        <Link href="/orders" className="mt-4 inline-block text-primary hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  let items: OrderItem[] = [];
  try {
    const parsed = JSON.parse(order.items);
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    items = [];
  }

  const currentStatus = normalizeStatus(order.status);
  const currentIndex = ORDER_STATUSES.indexOf(currentStatus as (typeof ORDER_STATUSES)[number]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href="/orders" className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to orders
      </Link>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Package className="h-6 w-6 text-primary" aria-hidden="true" />
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
              Order details
            </h1>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Reference <span className="font-mono">{order.orderRef}</span> · Placed{" "}
            {new Date(order.createdAt).toLocaleDateString("en-GH", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles(order.status)}`}>
          {statusLabel(order.status)}
        </span>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Order progress</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {ORDER_STATUSES.map((status, index) => {
              const done = index <= currentIndex;
              return (
                <li key={status} className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                    aria-hidden="true"
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                  </span>
                  <span className={`text-sm ${done ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                    {statusLabel(status)}
                  </span>
                </li>
              );
            })}
          </ol>
          {order.trackingNumber && (
            <p className="mt-5 rounded-lg bg-muted/50 p-3 text-sm text-foreground">
              Tracking number: <span className="font-mono font-medium">{order.trackingNumber}</span>
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Items</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 text-sm">
                <span className="text-muted-foreground">
                  {item.name} <span aria-label={`quantity ${item.quantity}`}>x{item.quantity}</span>
                </span>
                <span className="font-medium text-foreground">{formatGHS(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="eyebrow">Total</span>
            <span className="font-serif text-xl font-semibold text-primary">{formatGHS(Number(order.total))}</span>
          </div>
        </CardContent>
      </Card>

      {(order.shippingAddress || order.phone || order.customerName) && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Delivery details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-muted-foreground">
            {order.customerName && <p className="font-medium text-foreground">{order.customerName}</p>}
            {order.phone && <p>{order.phone}</p>}
            {order.shippingAddress && <p>{order.shippingAddress}</p>}
          </CardContent>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap gap-4 text-sm">
        <a
          href={whatsappLink(STORE_WHATSAPP, `Hi, I have a question about order ${order.orderRef}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary hover:underline"
        >
          Message us on WhatsApp about this order
        </a>
        <Link href="/contact" className="font-medium text-primary hover:underline">
          Contact us
        </Link>
      </div>
    </div>
  );
}
