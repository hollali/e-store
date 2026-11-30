"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { urlFor } from "../lib/sanity";
import { Heart, Minus, Plus } from "lucide-react";
import { cn, getCartItemId } from "@/lib/utils";
import { hasVariants, isSoldOut, KNOWN_SIZES, LOW_STOCK_THRESHOLD } from "@/lib/inventory";
import type { ProductVariant } from "@/app/interface";

export interface ProductCart {
  name: string;
  description?: string;
  price: number;
  currency: string;
  image: any;
  price_id: string;
  slug?: string;
  variants?: ProductVariant[];
}

export default function AddToBag({
  currency,
  description,
  image,
  name,
  price,
  price_id,
  slug,
  variants,
}: ProductCart) {
  const { addItem, handleCartClick } = useCart();
  const { isInWishlist, toggleItem } = useWishlist();
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState<string | null>(null);
  const inWishlist = isInWishlist(price_id);
  const imageUrl = image ? urlFor(image).url() : "";

  const trackStock = hasVariants(variants);
  const soldOut = isSoldOut(variants);
  const sizeOptions: { size: string; stock: number }[] = trackStock
    ? variants!
    : KNOWN_SIZES.map((option) => ({ size: option, stock: 99 }));

  useEffect(() => {
    if (trackStock && size && !variants?.some((variant) => variant.size === size && variant.stock > 0)) {
      setSize(null);
      setQuantity(1);
    }
  }, [trackStock, size, variants]);

  const selectedVariant = trackStock && size
    ? variants!.find((variant) => variant.size === size)
    : undefined;
  const maxQuantity = selectedVariant ? Math.max(1, Number(selectedVariant.stock)) : 99;
  const needsSize = trackStock && !size;

  const handleAdd = () => {
    if (soldOut || needsSize) return;
    addItem({
      id: getCartItemId(price_id, size),
      name: size ? `${name} (${size})` : name,
      description,
      price,
      currency,
      image: imageUrl,
      quantity: Math.min(quantity, maxQuantity),
    });
    handleCartClick();
  };

  return (
    <div className="w-full space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span id="size-label" className="eyebrow">
            Select size
          </span>
          {trackStock && (
            <span className="text-xs text-muted-foreground">
              {soldOut ? "Currently unavailable" : "Sizes with stock shown below"}
            </span>
          )}
        </div>
        <div role="radiogroup" aria-labelledby="size-label" className="flex flex-wrap gap-2">
          {sizeOptions.map((option) => {
            const unavailable = trackStock && Number(option.stock) <= 0;
            return (
              <button
                key={option.size}
                type="button"
                role="radio"
                aria-checked={size === option.size}
                disabled={unavailable}
                aria-label={unavailable ? `Size ${option.size} sold out` : `Size ${option.size}`}
                onClick={() => {
                  setSize(size === option.size ? null : option.size);
                  setQuantity(1);
                }}
                className={cn(
                  "flex h-11 min-w-11 items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  unavailable
                    ? "cursor-not-allowed border-border text-muted-foreground/50 line-through"
                    : size === option.size
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-foreground hover:border-primary/50",
                )}
              >
                {option.size}
              </button>
            );
          })}
        </div>
        {trackStock && selectedVariant && Number(selectedVariant.stock) <= LOW_STOCK_THRESHOLD && (
          <p className="mt-2 text-xs font-medium text-amber-700">
            Only {Number(selectedVariant.stock)} left in {selectedVariant.size}
          </p>
        )}
        {trackStock && needsSize && !soldOut && (
          <p className="mt-2 text-xs text-muted-foreground">Choose a size to continue.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex items-center gap-1 rounded-full border border-border bg-background p-1"
          aria-label="Quantity"
        >
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="w-8 text-center text-sm font-semibold text-foreground" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
            disabled={quantity >= maxQuantity}
            aria-label="Increase quantity"
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <Button onClick={handleAdd} disabled={soldOut || needsSize} className="h-11 flex-1 rounded-full px-6">
          {soldOut ? "Sold out" : needsSize ? "Select a size" : "Add to bag"}
        </Button>
        <button
          type="button"
          onClick={() =>
            toggleItem({ id: price_id, name, price, image: imageUrl, slug })
          }
          aria-pressed={inWishlist}
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-foreground hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Heart
            aria-hidden="true"
            className={`h-5 w-5 ${inWishlist ? "fill-red-500 text-red-500" : ""}`}
          />
        </button>
      </div>
    </div>
  );
}
