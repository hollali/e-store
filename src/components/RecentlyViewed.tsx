"use client";

import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";

type RecentProduct = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  slug: string;
};

const STORAGE_KEY = "africvogue_recently_viewed";
const UPDATE_EVENT = "recently-viewed-updated";

export function TrackProductView({ product }: { product: RecentProduct }) {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const items: RecentProduct[] = raw ? JSON.parse(raw) : [];
      const next = [product, ...items.filter((item) => item.id !== product.id)].slice(0, 8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(UPDATE_EVENT));
    } catch {
      return;
    }
  }, [product]);

  return null;
}

export default function RecentlyViewed() {
  const [items, setItems] = useState<RecentProduct[]>([]);

  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        setItems(Array.isArray(parsed) ? parsed : []);
      } catch {
        setItems([]);
      }
    };
    read();
    window.addEventListener(UPDATE_EVENT, read);
    return () => window.removeEventListener(UPDATE_EVENT, read);
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
        Recently viewed
      </h2>
      <div
        className="mt-4 flex snap-x gap-4 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none" }}
      >
        {items.map((product) => (
          <div key={product.id} className="w-[48%] shrink-0 snap-start sm:w-1/3 lg:w-1/5">
            <ProductCard
              product={{
                _id: product.id,
                name: product.name,
                price: product.price,
                imageUrl: product.imageUrl,
                slug: product.slug,
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
