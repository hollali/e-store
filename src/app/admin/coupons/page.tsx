"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tag } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Coupon {
  id: string;
  code: string;
  type: string;
  value: string;
  minOrder: string;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
}

export default function AdminCouponsPage() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState("percent");
  const [value, setValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons");
      if (res.status === 403) {
        setError("You do not have access to coupon management.");
        return;
      }
      if (!res.ok) throw new Error("Failed");
      setCoupons(await res.json());
    } catch {
      setError("Could not load coupons.");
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

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          type,
          value,
          minOrder,
          maxUses,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not create coupon");
        return;
      }
      setCoupons((prev) => [data, ...prev]);
      setCode("");
      setValue("");
      setMinOrder("");
      setMaxUses("");
      setExpiresAt("");
    } catch {
      setError("Could not create coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(coupon: Coupon) {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id, active: !coupon.active }),
    });
    if (res.ok) {
      const updated = await res.json();
      setCoupons((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    }
  }

  if (isPending || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
        <div className="mt-8 h-40 animate-pulse rounded-xl bg-muted" />
        <span className="sr-only">Loading coupons…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <Tag className="h-6 w-6 text-primary" aria-hidden="true" />
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">Discount codes</h1>
      </div>
      <p className="mt-2">
        <Link href="/admin/orders" className="text-sm text-primary hover:underline">
          Back to orders
        </Link>
      </p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Create a code</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="code" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Code</label>
              <input id="code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="WELCOME10" className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm uppercase outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="type" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Type</label>
              <select id="type" value={type} onChange={(e) => setType(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary">
                <option value="percent">Percentage</option>
                <option value="fixed">Fixed amount (GH₵)</option>
              </select>
            </div>
            <div>
              <label htmlFor="value" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Value</label>
              <input id="value" required type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "percent" ? "10" : "20"} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="min-order" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Minimum order (GH₵)</label>
              <input id="min-order" type="number" min="0" step="0.01" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="0" className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="max-uses" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Usage limit</label>
              <input id="max-uses" type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Unlimited" className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="expires" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Expires (optional)</label>
              <input id="expires" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create coupon"}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="mt-8 space-y-3">
        {coupons.length === 0 && <p className="text-sm text-muted-foreground">No codes yet.</p>}
        {coupons.map((coupon) => (
          <Card key={coupon.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-mono text-sm font-semibold text-foreground">{coupon.code}</p>
                <p className="text-xs text-muted-foreground">
                  {coupon.type === "percent" ? `${coupon.value}% off` : `GH₵ ${coupon.value} off`} · min GH₵ {coupon.minOrder} · used {coupon.usedCount}
                  {coupon.maxUses ? ` / ${coupon.maxUses}` : ""}
                  {coupon.expiresAt ? ` · expires ${new Date(coupon.expiresAt).toLocaleDateString()}` : ""}
                </p>
              </div>
              <Button variant={coupon.active ? "outline" : "default"} size="sm" onClick={() => toggle(coupon)}>
                {coupon.active ? "Disable" : "Enable"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
