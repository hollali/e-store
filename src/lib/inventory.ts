import type { ProductVariant } from "@/app/interface";

export const LOW_STOCK_THRESHOLD = 5;
export const KNOWN_SIZES = ["XS", "S", "M", "L", "XL"];

export function hasVariants(variants?: ProductVariant[] | null): boolean {
  return Array.isArray(variants) && variants.length > 0;
}

export function availableVariants(variants?: ProductVariant[] | null): ProductVariant[] {
  if (!hasVariants(variants)) return [];
  return variants!.filter((variant) => Number(variant?.stock) > 0);
}

export function isSoldOut(variants?: ProductVariant[] | null): boolean {
  return hasVariants(variants) && availableVariants(variants).length === 0;
}

export function isLowStock(variants?: ProductVariant[] | null): boolean {
  if (!hasVariants(variants)) return false;
  return availableVariants(variants).some(
    (variant) => Number(variant.stock) <= LOW_STOCK_THRESHOLD,
  );
}

export function stockForSize(
  variants: ProductVariant[] | null | undefined,
  size: string | null | undefined,
): number | null {
  if (!hasVariants(variants)) return null;
  const match = variants!.find((variant) => variant.size === size);
  return match ? Number(match.stock) : 0;
}
