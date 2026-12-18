import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (env.DRIVESEAL_LOCAL !== "1" || env.SITE_URL !== "http://127.0.0.1:3210") throw Error("Local tests only");
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
const cookie = async (p: Page, key: string) => (await p.context().cookies()).find((c) => c.name === key);
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("optional cookies are off by default, consent can be changed and removed", async ({ page: p }) => {
  await p.goto("/");
  const note = p.getByRole("complementary", { name: "Cookie choices" });
  await expect(note).toBeVisible();
  await button(p, "Concrete").click();
  expect(await cookie(p, "ds_surface")).toBeUndefined();
  expect(await cookie(p, "ds_consent")).toBeUndefined();
  await button(p, "Essential only").click();
  await expect(note).toHaveCount(0);
  const essential = await cookie(p, "ds_consent");
  expect(essential?.value).toEqual("v1-essential");
  expect(essential!.expires - Date.now() / 1000).toBeCloseTo(180 * 86400, -2);
  await button(p, "Concrete").click();
  expect(await cookie(p, "ds_surface")).toBeUndefined();
  await p.reload();
  await expect(note).toHaveCount(0);
  await expect(button(p, "Asphalt")).toHaveAttribute("aria-pressed", "true");

  const settings = button(p, "Cookie settings");
  const dialog = p.getByRole("dialog", { name: "Cookie settings" });
  await settings.click();
  await expect(dialog).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(settings).toBeFocused();
  await settings.click();
  await button(p, "Allow preferences").click();
  await expect(dialog).not.toBeVisible();
  await button(p, "Concrete").click();
  const saved = await cookie(p, "ds_surface");
  expect(saved?.value).toEqual("concrete");
  expect(saved!.expires - Date.now() / 1000).toBeCloseTo(30 * 86400, -2);
  await p.reload();
  await expect(button(p, "Concrete")).toHaveAttribute("aria-pressed", "true");
  await p.locator(".siteLinks").getByRole("link", { name: "Cookie Policy", exact: true }).click();
  await expect(p.locator("h1")).toHaveText("Cookie Policy");
  await p.locator(".policyChoice button.openCookies").click();
  await expect(dialog).toContainText("On");
  await button(p, "Essential only").click();
  expect(await cookie(p, "ds_surface")).toBeUndefined();
  await p.goto("/");
  await expect(button(p, "Asphalt")).toHaveAttribute("aria-pressed", "true");
  await expect(note).not.toBeVisible();
});

test("cookie consent never stores a guessed selection and stale cookies are ignored", async ({ page: p }) => {
  await p.context().addCookies([
    { url: env.SITE_URL!, name: "ds_surface", value: "concrete" },
    { url: env.SITE_URL!, name: "ds_consent", value: "old" },
  ]);
  await p.goto("/");
  await expect(button(p, "Asphalt")).toHaveAttribute("aria-pressed", "true");
  await button(p, "Allow preferences").click();
  expect(await cookie(p, "ds_surface")).toBeUndefined();
  await button(p, "Asphalt").click();
  expect((await cookie(p, "ds_surface"))?.value).toEqual("asphalt");
  await button(p, "Cookie settings").click();
  await button(p, "Essential only").click();
  expect(await cookie(p, "ds_surface")).toBeUndefined();
});

test("native scrolling without a page scrollbar and responsive public pages", async ({ page: p }) => {
  test.setTimeout(90000);
  await p.setViewportSize({ width: 1440, height: 848 });
  await p.goto("/");
  await p.keyboard.press("PageDown");
  await expect.poll(() => p.evaluate(() => scrollY)).toBeGreaterThan(100);
  await p.keyboard.press("Home");
  await expect.poll(() => p.evaluate(() => scrollY)).toEqual(0);
  await p.mouse.wheel(0, 400);
  await expect.poll(() => p.evaluate(() => scrollY)).toBeGreaterThan(100);
  for (const route of [
    "/",
    "/estimate?path=photo",
    "/s/demo",
    "/privacy",
    "/cookies",
    "/terms",
    "/accessibility",
    "/contact",
    "/missing-test",
    "/admin",
  ]) {
    const response = await p.goto(route);
    expect(response?.status()).toEqual(route === "/missing-test" ? 404 : 200);
    await expect(p.locator("h1")).toBeVisible();
    if (route !== "/admin") {
      await expect(p.locator(".siteLinks nav > a")).toHaveCount(5);
      await expect(p.locator(".siteLinks .openCookies")).toBeVisible();
    }
    for (const width of [360, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      const sizes = await p.evaluate(() => {
        const el = document.documentElement;
        return [
          el.scrollWidth - innerWidth,
          innerWidth - el.clientWidth,
          getComputedStyle(el).scrollbarWidth,
        ];
      });
      expect(sizes, route + " @ " + width).toEqual([0, 0, "none"]);
    }
  }
});

test("privacy link preserves an unfinished photo estimate and consent does not affect private uploads", async ({
  page: p,
}) => {
  await p.goto("/estimate?path=photo");
  await expect(p.locator("input[type=file]")).toBeEnabled();
  await p.locator("input[type=file]").setInputFiles("tests/fixtures/sample.heic");
  await expect(p.locator(".photoBox img")).toBeVisible();
  const id = (await cookie(p, "ds_upload"))!;
  expect(id.httpOnly).toBe(true);
  const tab = p.waitForEvent("popup");
  await p.getByText("How we handle photos", { exact: false }).click();
  const policy = await tab;
  await expect(policy).toHaveURL(/privacy#photos$/);
  await policy.close();
  await button(p, "Cookie settings").click();
  await button(p, "Essential only").click();
  expect((await cookie(p, "ds_upload"))!.value).toEqual(id.value);
  await expect(p.locator(".photoBox img")).toBeVisible();
});

test("privacy requests reach only the owner, resist duplicate sends, resolve and delete", async ({
  page: p,
  request,
}) => {
  const headers = { Origin: env.SITE_URL!, "X-DriveSeal": "1" };
  const marker = "Local inbox test " + randomUUID();
  await p.goto("/privacy");
  await p.getByText("Send a privacy request").click();
  await expect(p.getByLabel("Topic")).toHaveValue("Privacy request");
  await p.getByLabel("Email address").fill("inbox@example.org");
  await p.getByLabel("Message", { exact: true }).fill(marker);
  const payload = p.waitForRequest((r) => r.url().endsWith("/api/message"));
  await button(p, "Send message").click();
  await expect(p.locator("h2").filter({ hasText: "Message received" })).toBeVisible();
  const data = (await payload).postDataJSON();
  expect((await request.post("/api/message", { headers, data })).status()).toBe(200);
  expect((await request.post("/api/message", { headers, data: { ...data, website: "spam" } })).status()).toBe(
    400,
  );
  expect(
    (
      await request.post("/api/admin", { headers, data: { op: "messages", offset: 0, resolved: false } })
    ).status(),
  ).toBe(401);
  await p.goto("/admin");
  await p.getByLabel("Email address").fill(env.LOCAL_EMAIL!);
  await p.getByLabel("Password").fill(env.LOCAL_PASSWORD!);
  await button(p, "Sign in").click();
  await button(p, "Messages").click();
  const row = p.locator(".messageRow").filter({ hasText: marker });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Privacy request");
  await expect(row.locator("a")).toHaveAttribute("href", "mailto:inbox@example.org");
  await row.getByText("Mark resolved").click();
  await expect(row).toHaveCount(0);
  await button(p, "Resolved").click();
  await expect(row).toHaveCount(1);
  p.once("dialog", (d) => d.accept());
  await row.getByText("Delete message").click();
  await expect(row).toHaveCount(0);
  await button(p, "Refresh").click();
  await expect(p.locator(".messageRow").first().or(p.getByText("No resolved messages."))).toBeVisible();
  await expect(row).toHaveCount(0);
});

test("first-visit banner floats above content until a choice, leaving room for mobile actions", async ({
  page: p,
}) => {
  await p.goto("/");
  const banner = p.getByRole("complementary", { name: "Cookie choices" });
  await expect(banner).toHaveCSS("position", "fixed");
  const rect = (await banner.boundingBox())!;
  expect(rect.y + rect.height).toBeLessThan(844);
  expect(rect.y + rect.height).toBeGreaterThan(800);
  await p.evaluate(() => scrollTo(0, 1080));
  const cta = p.locator(".stickyCTA");
  await expect(cta).toBeVisible();
  const buttonRect = (await cta.boundingBox())!;
  expect(buttonRect.y + buttonRect.height).toBeLessThan(rect.y);
  expect((await banner.boundingBox())!.y).toEqual(rect.y);
  await p.keyboard.press("End");
  const settings = button(p, "Cookie settings");
  await expect
    .poll(async () => {
      const area = (await settings.boundingBox())!;
      return area.y + area.height;
    })
    .toBeLessThan(rect.y);
  await settings.click();
  await expect(banner).toBeHidden();
  await p.keyboard.press("Escape");
  await expect(banner).toBeVisible();
  await p.goto("/contact");
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Essential only" }).click();
  await expect(banner).not.toBeVisible();
  await p.goto("/estimate");
  await expect(p.getByLabel("ZIP code")).toBeEnabled();
  await expect(banner).toHaveCount(0);
});
