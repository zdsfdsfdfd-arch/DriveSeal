import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import type { PageState } from "../lib/content";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (
  env.DRIVESEAL_LOCAL !== "1" ||
  env.SITE_URL !== "http://127.0.0.1:3210" ||
  !env.DATABASE_URL?.includes("@127.0.0.1:55472/postgres")
)
  throw Error("Local tests only");
const headers = { Origin: env.SITE_URL, "X-DriveSeal": "1" };
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("service page → server quote → editable estimate with ZIP, area and surface", async ({ page: p }) => {
  await p.goto("/");
  await p.getByRole("button", { name: "Essential only" }).click();
  await p.getByRole("button", { name: "Open navigation" }).click();
  await p.getByRole("navigation", { name: "Main" }).getByText("Services").click();
  await expect(p).toHaveURL(/\/services$/);
  await p.getByRole("link", { name: "Asphalt sealcoating", exact: true }).click();
  await expect(p).toHaveURL(/\/services\/asphalt$/);
  await p.getByLabel("ZIP code").fill("99301");
  await p.getByLabel("Area (sq ft)").fill("680");
  await p.getByRole("button", { name: "Check range" }).click();
  await expect(p.locator(".quickResult")).toContainText("$170 – $272");
  await p.getByText("Continue with these details").click();
  await expect(p.getByLabel("Area (sq ft)")).toHaveValue("680");
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(p.getByLabel("ZIP code")).toHaveValue("99301");
  await expect(p.getByRole("button", { name: "Asphalt" })).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator(".price")).toContainText("$170 – $272");
  await p.getByRole("button", { name: "Concrete" }).click();
  await expect(p.locator(".price")).toContainText("$272 – $408");
});
test("responsive pages, project visibility, FAQ and coverage use public data", async ({
  page: p,
  request,
}) => {
  test.setTimeout(100000);
  const result = await request.get("/api/pages");
  expect(result.ok()).toBe(true);
  const paths = (await result.json()).map((item: { path: string }) => item.path) as string[];
  for (const path of [
    "/services",
    "/services/asphalt",
    "/services/concrete",
    "/how-it-works",
    "/photo-guide",
    "/faq",
    "/service-area",
  ]) {
    expect(paths).toContain(path);
    const res = await p.goto(path);
    expect(res?.status()).toBe(200);
    await expect(p.locator("h1")).toHaveCount(1);
    for (const width of [360, 390, 768, 996, 1120, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      const overflows = await p.evaluate(() =>
        Array.from(document.querySelectorAll("header,main,footer,body"))
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.tagName),
      );
      expect(overflows, path + " width " + width).toEqual([]);
    }
  }
  await p.getByRole("button", { name: "Kennewick", exact: true }).click();
  await p.locator(".cityCodes a").filter({ hasText: "99336" }).click();
  await expect(p.getByLabel("ZIP code")).toHaveValue("99336");
  await p.goto("/faq");
  await p.getByLabel("Search questions").fill("price");
  await expect(p.locator(".answers .question")).toHaveCount(1);
  await p.getByLabel("Search questions").fill("xxxxxx");
  await expect(p.getByText("Ask DriveSeal")).toBeVisible();
  await p.getByLabel("Clear search").click();
  await expect(p.locator(".question").first()).toBeVisible();
  if (!paths.includes("/work")) {
    await expect(p.getByText("Our Work", { exact: true })).toHaveCount(0);
    expect((await request.get("/work")).status()).toBe(404);
  }
  expect((await request.get("/services/missing")).status()).toBe(404);
});

test("only owner may edit, drafts stay private, publish survives a reload and stale saves are rejected", async ({
  page: p,
  request,
}) => {
  const post = (data: unknown) => request.post("/api/admin", { headers, data: data as object });
  expect((await post({ op: "pages" })).status()).toBe(401);
  expect((await post({ op: "editPage", mode: "draft" })).status()).toBe(401);
  const sql = postgres(env.DATABASE_URL!);
  const marker = "Local test " + randomUUID();
  const path = "services/concrete";
  try {
    const existing = await sql`select 1 from ds.site_pages where path=${path}`;
    test.skip(existing.length > 0, "Keep the owner's existing page intact");
    await p.goto("/admin");
    await p.getByLabel("Email address").fill(env.LOCAL_EMAIL!);
    await p.getByLabel("Password").fill(env.LOCAL_PASSWORD!);
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.getByRole("button", { name: "Pages", exact: true }).click();
    await p.getByLabel("Choose a page").selectOption(path);
    await p.getByLabel("Headline").fill(marker);
    await p.getByRole("button", { name: "Save draft" }).click();
    await expect(p.getByRole("status")).toContainText("Draft saved");
    const admin = (data: unknown) => p.request.post("/api/admin", { headers, data: data as object });
    const pages: PageState[] = await (await admin({ op: "pages" })).json();
    const row = pages.find((r) => r.path === path)!;
    expect(row.draft?.headline).toBe(marker);
    expect(await (await request.get("/api/pages")).text()).not.toContain(marker);
    expect(await (await request.get("/" + path)).text()).not.toContain(marker);
    const stale = await admin({ op: "editPage", mode: "publish", path, copy: row.draft, revision: 0 });
    expect(stale.status()).toBe(409);
    const invalid = await admin({
      op: "editPage",
      mode: "publish",
      path,
      copy: { ...row.draft, headline: " " },
      revision: 1,
    });
    expect(invalid.status()).toBe(400);
    await p.getByRole("button", { name: "Publish page" }).click();
    await expect(p.getByRole("status")).toContainText("Page published");
    const view = await p.context().newPage();
    await view.goto("/" + path);
    await view.reload();
    await expect(view.locator("h1")).toHaveText(marker);
    expect(await (await request.get("/api/pages")).text()).toContain(marker);
    await view.close();
    await p.getByLabel("Headline").fill(marker + " Draft");
    await p.getByRole("button", { name: "Save draft" }).click();
    await expect(p.getByRole("status")).toContainText("Draft saved");
    p.once("dialog", (d) => d.accept());
    await p.getByRole("button", { name: "Discard draft" }).click();
    await expect(p.getByLabel("Headline")).toHaveValue(marker);
  } finally {
    await sql`delete from ds.site_pages where path=${path} and (live is null or live->>'headline'=${marker}) and (draft is null or draft->>'headline' in (${marker},${marker + " Draft"})) and (draft is not null or live is not null)`;
    await sql.end();
  }
});
