import { printUrl } from "@/lib/server";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/s/"] },
    sitemap: printUrl ? printUrl + "/sitemap.xml" : undefined,
  };
}
