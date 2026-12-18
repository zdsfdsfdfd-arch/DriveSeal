import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (env.DRIVESEAL_LOCAL !== "1" || env.SITE_URL !== "http://127.0.0.1:3210") throw Error("Local tests only");
test("guide selection reaches the first pin and remains editable", async ({ page: p }) => {
  await p.goto("/");
  await p.getByRole("button", { name: "Show stains" }).click();
  await expect(p.getByRole("heading", { name: "2. Stains" })).toBeVisible();
  await p.getByRole("button", { name: "Next spot" }).click();
  await expect(p.getByRole("heading", { name: "3. Broken edges" })).toBeVisible();
  await p.getByText("Send a photo of this issue").click();
  await expect(p.locator("input[type=file]")).toBeEnabled();
  await p.locator("input[type=file]").setInputFiles("tests/fixtures/sample.heic");
  await p.getByText("Add a spot").click();
  await expect(p.getByRole("button", { name: "Edge damage", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await p.getByRole("button", { name: "Stain", exact: true }).click();
  await expect(p.getByRole("button", { name: "Stain", exact: true })).toHaveAttribute("aria-pressed", "true");
});
test("ZIPs are checked on the server and passed to the estimate", async ({ page: p }) => {
  await p.goto("/");
  const zip = p.getByRole("textbox", { name: "ZIP code" });
  await zip.fill("00000");
  await p.getByText("Check ZIP", { exact: true }).click();
  await expect(p.getByRole("link", { name: "Check availability" })).toBeVisible();
  await zip.fill("99301");
  await p.getByText("Check ZIP", { exact: true }).click();
  await expect(p.getByText("We serve Pasco, WA.")).toBeVisible();
  await p.locator(".zipAnswer a").click();
  await expect(p.getByLabel("ZIP code")).toHaveValue("99301");
});
test("mobile menu, motion preferences, comparison and FAQ", async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/");
  const slider = p.getByRole("slider");
  await expect(slider).toHaveCSS("--split", "45%");
  await p.getByRole("button", { name: "Open navigation" }).click();
  await p.getByRole("navigation", { name: "Main" }).getByText("FAQ").click();
  await expect(p).toHaveURL(/\/faq$/);
  const q = p.getByRole("button", { name: /Can I get an estimate/ });
  await q.click();
  await expect(q).toHaveAttribute("aria-expanded", "true");
  await q.click();
  await expect(q).toHaveAttribute("aria-expanded", "false");
  await p.getByRole("link", { name: "Back to top" }).click();
  await p.getByRole("navigation", { name: "Breadcrumb" }).getByText("Home").click();
  await expect(p).toHaveURL("http://127.0.0.1:3210/");
  await p.getByRole("button", { name: "Show before" }).click();
  await expect(slider).toHaveCSS("--split", "100%");
});
test("actual slider drag and scroll-driven truck", async ({ page: p }) => {
  await p.setViewportSize({ width: 1440, height: 920 });
  await p.goto("/");
  await p.waitForLoadState("networkidle");
  const slider = p.getByRole("slider");
  const b = (await slider.boundingBox())!;
  await p.mouse.move(b.x + b.width * 0.28, b.y + b.height * 0.6);
  await p.mouse.down();
  await p.mouse.move(b.x + b.width * 0.77, b.y + b.height * 0.6, { steps: 10 });
  await p.mouse.up();
  await expect(slider).toHaveAttribute("aria-valuenow", "77");
  await p.locator(".landscape").scrollIntoViewIfNeeded();
  const truck = p.locator(".truck");
  const x = await truck.evaluate((el) => el.getBoundingClientRect().left);
  await p.mouse.wheel(0, 190);
  await expect.poll(() => truck.evaluate((el) => el.getBoundingClientRect().left)).toBeGreaterThan(x + 15);
});
