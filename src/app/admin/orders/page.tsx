"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, RefreshCw } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { formatGHS } from "@/lib/utils";
import { ORDER_STATUSES, normalizeStatus, statusLabel, statusStyles } from "@/lib/orderStatus";
import { whatsappLink, orderStatusMessage } from "@/lib/whatsapp";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface AdminOrder {
  id: string;
  orderRef: string;
  total: string;
  items: string;
  status: string;
  trackingNumber: string | null;
  email: string | null;
  customerName: string | null;
  phone: string | null;
  shippingAddress: string | null;
  createdAt: string;
  updatedAt?: string;
}

export default function AdminOrdersPage() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState("all");
  const [drafts, setDrafts] = useState<Record<string, { status: string; trackingNumber: string }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/orders");
      if (res.status === 403) {
        setError("You do not have access to order management.");
        return;
      }
      if (!res.ok) throw new Error("Failed to load");
      const data: AdminOrder[] = await res.json();
      setOrders(data);
      const next: Record<string, { status: string; trackingNumber: string }> = {};
      for (const order of data) {
        next[order.id] = {
          status: normalizeStatus(order.status),
          trackingNumber: order.trackingNumber || "",
        };
      }
      setDrafts(next);
    } catch {
      setError("Could not load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.push("/sign-in");
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPending, session?.user, router]);

  const visible = useMemo(
    () => (filter === "all" ? orders : orders.filter((o) => normalizeStatus(o.status) === filter)),
    [orders, filter],
  );

  const stats = useMemo(() => {
    const now = new Date();
    let revenue = 0;
    let monthRevenue = 0;
    let monthCount = 0;
    const products = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const order of orders) {
      const total = Number(order.total) || 0;
      revenue += total;
      const date = new Date(order.createdAt);
      if (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) {
        monthRevenue += total;
        monthCount += 1;
      }
      try {
        const items = JSON.parse(order.items);
        if (!Array.isArray(items)) continue;
        for (const item of items) {
          const key = String(item?.id || item?.name || "unknown");
          const previous = products.get(key) || { name: String(item?.name || key), quantity: 0, revenue: 0 };
          previous.quantity += Number(item?.quantity) || 0;
          previous.revenue += (Number(item?.price) || 0) * (Number(item?.quantity) || 0);
          products.set(key, previous);
        }
      } catch {
        continue;
      }
    }
    return {
      revenue,
      count: orders.length,
      monthRevenue,
      monthCount,
      average: orders.length ? revenue / orders.length : 0,
      top: Array.from(products.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    };
  }, [orders]);

  async function save(order: AdminOrder) {
    const draft = drafts[order.id];
    if (!draft) return;
    setBusyId(order.id);
    setError("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: order.id,
          status: draft.status,
          trackingNumber: draft.trackingNumber,
        }),
      });
      if (!res.ok) throw new Error("Failed to update");
      const updated: AdminOrder = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch {
      setError("Could not update that order.");
    } finally {
      setBusyId(null);
    }
  }

  if (isPending || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
        <div className="mt-8 space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <span className="sr-only">Loading orders…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ClipboardList className="h-6 w-6 text-primary" aria-hidden="true" />
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
              Order management
            </h1>
            <p className="text-sm text-muted-foreground">{orders.length} orders</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-sm text-muted-foreground">
            Filter
          </label>
          <select
            id="status-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusLabel(status)}
              </option>
            ))}
          </select>
          <Button variant="outline" size="icon" onClick={load} aria-label="Refresh orders">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-5"><p className="eyebrow">Total sales</p><p className="mt-1 font-serif text-2xl font-semibold text-foreground">{formatGHS(stats.revenue)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="eyebrow">Orders</p><p className="mt-1 font-serif text-2xl font-semibold text-foreground">{stats.count}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="eyebrow">This month</p><p className="mt-1 font-serif text-2xl font-semibold text-foreground">{formatGHS(stats.monthRevenue)}</p><p className="text-xs text-muted-foreground">{stats.monthCount} orders</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="eyebrow">Average order</p><p className="mt-1 font-serif text-2xl font-semibold text-foreground">{formatGHS(stats.average)}</p></CardContent></Card>
      </div>

      {stats.top.length > 0 && (
        <Card className="mt-4">
          <CardContent className="p-5">
            <p className="eyebrow">Best sellers</p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {stats.top.map((product) => (
                <li key={product.name} className="text-muted-foreground">
                  <span className="font-medium text-foreground">{product.name}</span> · {product.quantity} sold · {formatGHS(product.revenue)}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </p>
      )}

      {!error && visible.length === 0 && (
        <p className="mt-12 text-center text-sm text-muted-foreground">No orders to show.</p>
      )}

      <div className="mt-8 space-y-5">
        {visible.map((order) => {
          const draft = drafts[order.id];
          let items: { id: string; name: string; price: number; quantity: number }[] = [];
          try {
            const parsed = JSON.parse(order.items);
            if (Array.isArray(parsed)) items = parsed;
          } catch {
            items = [];
          }
          const changed =
            draft &&
            (draft.status !== normalizeStatus(order.status) ||
              draft.trackingNumber !== (order.trackingNumber || ""));

          return (
            <Card key={order.id}>
              <CardHeader className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5">
                <div>
                  <CardTitle className="text-base">
                    <span className="font-mono font-normal text-muted-foreground">{order.orderRef}</span>
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleString("en-GH")}
                    {order.customerName ? ` · ${order.customerName}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles(order.status)}`}>
                  {statusLabel(order.status)}
                </span>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="text-sm text-muted-foreground">
                    <p className="font-medium text-foreground">Customer</p>
                    <p>{order.email || "No email"}</p>
                    <p>{order.phone || "No phone"}</p>
                    <p>{order.shippingAddress || "No address provided"}</p>
                  </div>
                  <div>
                    <ul className="space-y-1 text-sm">
                      {items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3">
                          <span className="text-muted-foreground">
                            {item.name} x{item.quantity}
                          </span>
                          <span className="font-medium text-foreground">
                            {formatGHS(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-right font-serif text-lg font-semibold text-primary">
                      {formatGHS(Number(order.total))}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
                  <div>
                    <label
                      htmlFor={`status-${order.id}`}
                      className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      Status
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={draft?.status || "paid"}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [order.id]: { ...(prev[order.id] || { trackingNumber: "" }), status: e.target.value },
                        }))
                      }
                      className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(draft?.status === "shipped" || draft?.status === "delivered") && (
                    <div className="min-w-48 flex-1">
                      <label
                        htmlFor={`tracking-${order.id}`}
                        className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        Tracking number (optional)
                      </label>
                      <input
                        id={`tracking-${order.id}`}
                        value={draft?.trackingNumber || ""}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [order.id]: { ...(prev[order.id] || { status: "shipped" }), trackingNumber: e.target.value },
                          }))
                        }
                        placeholder="e.g. GHS-123456"
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  )}
                  <Button onClick={() => save(order)} disabled={!changed || busyId === order.id}>
                    {busyId === order.id ? "Saving…" : "Save"}
                  </Button>
                  {order.phone && (
                    <Button asChild variant="outline">
                      <a
                        href={whatsappLink(
                          order.phone,
                          orderStatusMessage({
                            customerName: order.customerName,
                            orderRef: order.orderRef,
                            statusLabel: statusLabel(draft?.status || order.status),
                            total: order.total,
                            trackingNumber: draft?.trackingNumber || order.trackingNumber,
                          }),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Notify on WhatsApp
                      </a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap gap-6 text-sm">
        <Link href="/admin/coupons" className="text-primary hover:underline">
          Manage discount codes
        </Link>
        <Link href="/orders" className="text-primary hover:underline">
          View your own orders
        </Link>
      </div>
    </div>
  );
}
