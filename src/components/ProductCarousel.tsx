"use client";

import { useEffect, useRef } from "react";
import ProductCard from "@/components/ProductCard";
import { simplifiedProduct } from "@/app/interface";

export default function ProductCarousel({ products }: { products: simplifiedProduct[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const items = [...products, ...products, ...products];

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || products.length === 0) return;

    let step = 0;
    let oneSet = 0;
    const measure = () => {
      const cards = el.querySelectorAll<HTMLElement>("[data-carousel-card]");
      if (cards.length < 2) return;
      step = cards[1].offsetLeft - cards[0].offsetLeft;
      oneSet = step * products.length;
      el.scrollLeft = oneSet;
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);

    const interval = setInterval(() => {
      if (!step || !oneSet) return;
      if (el.scrollLeft >= oneSet * 2 - 1) {
        el.scrollTo({ left: el.scrollLeft - oneSet, behavior: "auto" });
      }
      el.scrollBy({ left: step, behavior: "smooth" });
    }, 3000);

    return () => {
      clearInterval(interval);
      observer.disconnect();
    };
  }, [products]);

  return (
    <div className="mt-6">
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none" }}
      >
        {items.map((product, i) => (
          <div
            data-carousel-card
            key={`${product._id}-${i}`}
            className="w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] snap-start shrink-0"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  );
}
