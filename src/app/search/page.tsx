import { client } from "@/lib/sanity";
import { simplifiedProduct } from "@/app/interface";
import Link from "next/link";
import { Search, Lightbulb, ShoppingBag } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import Pagination from "@/components/Pagination";
import { getBatchRatings } from "@/lib/ratings";

const ITEMS_PER_PAGE = 12;

async function getData(query: string, page: number) {
  try {
    const sanitized = query.replace(/[^\p{L}\p{N}\s'-]/gu, "").trim().slice(0, 60);
    if (!sanitized) return { products: [], total: 0, similar: [] };

    const start = (page - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pattern = `*${sanitized}*`;

    const [products, total] = await Promise.all([
      client.fetch(
        `*[_type == "product" && name match $pattern] | order(_createdAt desc)[$start...$end]{
          _id,
          price,
          name,
          "slug": slug.current,
          "categoryName": category->name,
          "imageUrl": images[0].asset->url,
          price_id,
          variants[]{size,stock}
        }`,
        { start, end, pattern },
      ),
      client.fetch(
        `count(*[_type == "product" && name match $pattern])`,
        { pattern },
      ),
    ]);

    let enriched = products;
    try {
      const productIds = products.map((p: any) => p.price_id).filter(Boolean);
      const ratingMap = await getBatchRatings(productIds);
      enriched = products.map((p: any) => {
        const rating = p.price_id ? ratingMap.get(p.price_id) : undefined;
        return { ...p, rating: rating?.average, reviewCount: rating?.count };
      });
    } catch {
      // ratings unavailable, show products without ratings
    }

    let similar: any[] = [];
    if (products.length === 0) {
      try {
        similar = await client.fetch(
          `*[_type == "product" && category->name match $pattern] | order(_createdAt desc)[0...4]{
            _id,
            price,
            name,
            "slug": slug.current,
            "categoryName": category->name,
            "imageUrl": images[0].asset->url,
            price_id,
            variants[]{size,stock}
          }`,
          { pattern },
        );
        if (similar.length === 0) {
          similar = await client.fetch(
            `*[_type == "product"] | order(_createdAt desc)[0...4]{
              _id,
              price,
              name,
              "slug": slug.current,
              "categoryName": category->name,
              "imageUrl": images[0].asset->url,
              price_id,
              variants[]{size,stock}
            }`,
          );
        }
        const similarIds = similar.map((p: any) => p.price_id).filter(Boolean);
        const similarRatings = await getBatchRatings(similarIds);
        similar = similar.map((p: any) => {
          const r = p.price_id ? similarRatings.get(p.price_id) : undefined;
          return { ...p, rating: r?.average, reviewCount: r?.count };
        });
      } catch {
        similar = [];
      }
    }

    return { products: enriched, total, similar };
  } catch {
    return { products: [], total: 0, similar: [] };
  }
}

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Search - AfricVogue",
  description: "Search results for products at AfricVogue.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string };
}) {
  const query = searchParams.q || "";
  const currentPage = Math.max(1, Number(searchParams.page) || 1);
  const { products, total, similar } = await getData(query, currentPage);
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  return (
    <div className="bg-background">
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24 lg:max-w-7xl lg:px-8">
        <div className="flex flex-col items-center gap-2 mb-8">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
            {query ? `Search results for "${query}"` : "Search Products"}
          </h1>
          {query && total > 0 && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {total} {total === 1 ? "result" : "results"}
            </p>
          )}
          {!query && (
            <p className="text-muted-foreground flex items-center gap-2">
              <Search className="h-4 w-4" />
              Type a product name in the search bar above
            </p>
          )}
        </div>
        {products.length === 0 && query ? (
          <div className="text-center mt-8 max-w-lg mx-auto">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-muted mb-4">
              <Search className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-foreground mb-1">
              No results for &ldquo;{query}&rdquo;
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              We couldn&apos;t find any products matching your search. Try these instead:
            </p>
            <div className="flex flex-col items-center gap-3 mb-8">
              <div className="flex items-start gap-3 text-left w-full rounded-xl bg-muted/50 p-4">
                <Lightbulb className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Check your spelling</p>
                  <p className="text-xs text-muted-foreground">A small typo can change your results</p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-left w-full rounded-xl bg-muted/50 p-4">
                <ShoppingBag className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Try different keywords</p>
                  <p className="text-xs text-muted-foreground">Use broader terms like &quot;dress&quot; instead of &quot;evening gown&quot;</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2 mb-6">
              <Link
                href="/Men"
                className="px-4 py-2 text-sm font-medium rounded-full border border-border text-foreground hover:bg-muted transition-colors"
              >
                Browse Men
              </Link>
              <Link
                href="/Women"
                className="px-4 py-2 text-sm font-medium rounded-full border border-border text-foreground hover:bg-muted transition-colors"
              >
                Browse Women
              </Link>
              <Link
                href="/Accessories"
                className="px-4 py-2 text-sm font-medium rounded-full border border-border text-foreground hover:bg-muted transition-colors"
              >
                Browse Accessories
              </Link>
              <Link
                href="/all"
                className="px-4 py-2 text-sm font-medium rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                View All Products
              </Link>
            </div>
            {similar.length > 0 && (
              <div className="mt-12">
                <h3 className="font-serif text-xl font-semibold text-foreground mb-4 text-left">
                  You might like
                </h3>
                <div className="grid grid-cols-2 gap-y-8 gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
                  {similar.map((product: simplifiedProduct) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4 xl:gap-x-8">
              {products.map((product: simplifiedProduct) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              basePath="/search"
              searchParams={{ q: query }}
            />
          </>
        )}
      </div>
    </div>
  );
}
