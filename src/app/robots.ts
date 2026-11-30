import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/sign-in", "/sign-up", "/orders", "/wishlist", "/search"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
