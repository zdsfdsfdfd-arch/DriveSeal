import { policies } from "@/lib/policies";
import { pagePaths } from "@/lib/content";
import { printUrl, published } from "@/lib/server";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  if (!printUrl) return [];
  const showWork = (await published().catch(() => [])).length > 0;
  return [
    "/",
    "/estimate",
    "/contact",
    ...pagePaths.filter((path) => path !== "work" || showWork).map((p) => "/" + p),
    ...policies.map((p) => p.href),
  ].map((path) => ({ url: printUrl + path }));
}
