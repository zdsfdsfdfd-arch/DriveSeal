import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (env.DRIVESEAL_LOCAL !== "1" || env.SITE_URL !== "http://127.0.0.1:3210") throw Error("Local tests only");

for (const width of [360, 390, 768, 1440]) {
  test("comparison shows a single surface with no blade at " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto("/");
    await p.getByRole("button", { name: "Essential only" }).click();
    const panel = p.locator(".hero .compare");
    const bar = panel.locator(".compareViews");
    const slider = panel.getByRole("slider");
    const blade = panel.locator(".blade");
    const before = panel.getByRole("button", { name: "Show before" });
    const after = panel.getByRole("button", { name: "Show after" });
    const both = panel.getByRole("button", { name: "Compare both" });
    await expect(slider).toHaveAttribute("aria-valuenow", "45");
    const hintBox = (await panel.locator(".blade b").boundingBox())!;
    const buttons = (await bar.boundingBox())!;
    expect(hintBox.y + hintBox.height).toBeLessThanOrEqual(buttons.y);
    await after.click();
    await expect(after).toHaveAttribute("aria-pressed", "true");
    await expect(slider).toHaveCSS("--split", "0%");
    await expect(blade).toHaveCSS("opacity", "0");
    await expect(panel.locator(".sliderline")).toHaveCSS("opacity", "0");
    await expect(panel.getByRole("img")).toHaveCount(1);
    const visible = panel.getByRole("img");
    const preview = (await panel.getAttribute("data-photo-preview")) === "true";
    if (preview) {
      const source = await visible.evaluate((e: HTMLImageElement) => e.currentSrc);
      expect(source).toContain(width <= 700 ? "/driveway-small.webp" : "/driveway.webp");
      await expect(panel.locator(".photoSource")).toHaveText("Simulated finish");
      await expect(panel.locator(".photoSource")).toHaveAttribute(
        "href",
        /unsplash\.com\/photos\/.+-3Ignkeds3w8$/,
      );
      await expect(panel.locator(".finishPreview")).toHaveCSS("clip-path", /^inset\(0(px|%)?( 0(px|%)?)*\)$/);
      await expect(panel.locator(".scene")).toHaveJSProperty("complete", true);
    } else {
      await expect(panel.locator(".scene.before")).toHaveCSS("clip-path", /inset\(0%?p?x? 100%/);
    }
    await before.click();
    await expect(slider).toHaveCSS("--split", "100%");
    await expect(blade).toHaveCSS("opacity", "0");
    await expect(visible).toHaveCount(1);
    if (preview) {
      await expect(panel.locator(".photoSource")).toHaveText("Original photo");
      await expect(panel.locator(".finishPreview")).toHaveCSS("clip-path", / 100%\)$/);
    }
    await both.click();
    await expect(blade).toHaveCSS("opacity", "1");
    await expect(slider).toHaveCSS("--split", "45%");
    await expect(panel.getByRole("img")).toHaveCount(preview ? 1 : 2);
    if (preview) await expect(panel.locator(".finishPreview")).toHaveCSS("clip-path", / 45%\)$/);
    await slider.press("Home");
    await expect(after).toHaveAttribute("aria-pressed", "true");
    await slider.press("ArrowRight");
    await expect(slider).toHaveCSS("--split", "5%");
    await expect(blade).toHaveCSS("opacity", "1");
  });
}
