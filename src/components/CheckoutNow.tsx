"use client";

import { useState, useEffect } from "react";
import type { ProductCart } from "./AddToBag";
import { PaystackButton } from "react-paystack";
import { authClient } from "@/lib/auth/client";
import { useRouter } from "next/navigation";
import { getCartItemId } from "@/lib/utils";
import { hasVariants, isSoldOut, availableVariants } from "@/lib/inventory";

export default function CheckoutNow({
  currency,
  description,
  name,
  price,
  price_id,
  variants,
}: ProductCart) {
  const { data: session } = authClient.useSession();
  const isSignedIn = !!session?.user;
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const email = (session?.user as any)?.email ?? "";
  const trackStock = hasVariants(variants);
  const soldOut = isSoldOut(variants);
  const options = availableVariants(variants);
  const needsSize = trackStock && !selectedSize && options.length > 1;

  useEffect(() => {
    if (!isSignedIn) return;
    fetch("/api/profile").then((r) => r.json()).then((d) => { if (d && !d.error) setProfile(d); }).catch(() => {});
  }, [isSignedIn]);

  useEffect(() => {
    if (!trackStock) return;
    if (options.length === 1 && !selectedSize) setSelectedSize(options[0].size);
  }, [trackStock, options, selectedSize]);

  const hasPublicKey = Boolean(process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY);
  const itemId = getCartItemId(price_id, selectedSize);
  const itemName = selectedSize ? `${name} (${selectedSize})` : name;

  const config = {
    reference: `av-buynow-${Date.now()}`,
    email,
    amount: Math.round(price * 100),
    currency: "GHS",
    publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY as string,
  };

  async function persistOrder(orderRef: string) {
    if (!isSignedIn) return;
    try {
      await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderRef,
          total: price,
          items: [{ id: itemId, name: itemName, price, quantity: 1 }],
          email,
          customerName: (session?.user as any)?.name ?? "",
          phone: profile?.phone ?? "",
          shippingAddress: [profile?.addressLine1, profile?.addressLine2, profile?.city, profile?.region, profile?.postalCode, profile?.country].filter(Boolean).join(", "),
        }),
      });
    } catch {
      // order history is best-effort for buy-now
    }
  }

  const componentProps = {
    ...config,
    text: "Buy now",
    onSuccess: async (ref: any) => {
      const orderRef = ref?.reference ?? config.reference;
      await persistOrder(orderRef);
      if (isSignedIn) router.push("/orders");
    },
    onClose: () => {},
  };

  const sizeSelect = trackStock && options.length > 1 ? (
    <label className="mb-2 block text-xs font-medium text-muted-foreground">
      Size
      <select
        value={selectedSize || ""}
        onChange={(e) => setSelectedSize(e.target.value || null)}
        className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
      >
        <option value="">Select a size</option>
        {options.map((option) => (
          <option key={option.size} value={option.size}>
            {option.size} ({option.stock} left)
          </option>
        ))}
      </select>
    </label>
  ) : null;

  if (soldOut || !hasPublicKey || !email || needsSize) {
    return (
      <div className="inline-block">
        {sizeSelect}
        <button
          type="button"
          disabled
          title={
            soldOut
              ? "This product is sold out"
              : needsSize
                ? "Choose a size above to continue"
                : !email
                  ? "Sign in to use Buy Now (we need an email for receipt)"
                  : "Payment not configured"
          }
          className="h-11 w-full cursor-not-allowed rounded-full border border-border bg-background px-6 text-sm font-semibold text-muted-foreground/60"
        >
          {soldOut ? "Sold out" : needsSize ? "Choose a size above" : "Buy now"}
        </button>
        {!email && !soldOut && (
          <p className="mt-1 text-xs text-muted-foreground">Sign in to use Buy Now.</p>
        )}
      </div>
    );
  }

  return (
    <div className="inline-block">
      {sizeSelect}
      <PaystackButton
        {...componentProps}
        className="h-11 w-full rounded-full border border-border bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      />
      <span className="sr-only">
        Buy {itemName} now for {price} {currency}. {description}
      </span>
    </div>
  );
}
