import { client } from "@/lib/sanity";
import { SITE_URL } from "@/lib/site";

export default async function sitemap() {
  const baseUrl = SITE_URL;

  let productUrls: { url: string; lastModified: Date; changeFrequency: "weekly"; priority: number }[] = [];
  try {
    const productsQuery = `*[_type == "product"] | order(_createdAt desc)[0...500]{ "slug": slug.current }`;
    const products = await client.fetch(productsQuery);
    productUrls = products.map((product: { slug: string }) => ({
      url: `${baseUrl}/product/${product.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {
    // sitemap should not block the build
  }

  return [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 1 },
    { url: `${baseUrl}/all`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.9 },
    { url: `${baseUrl}/Men`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${baseUrl}/Women`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${baseUrl}/Accessories`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${baseUrl}/delivery`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${baseUrl}/returns`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    ...productUrls,
  ];
}
