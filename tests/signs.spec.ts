import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Essential only" }).click();
  await page.evaluate(() => document.fonts.ready.then(() => true));
});

test("tool links reach the guide, ZIP checker and measurements", async ({ page: p }) => {
  const routes = p.getByRole("navigation", { name: "Driveway tools" });
  const zip = p.getByRole("textbox", { name: "ZIP code" });
  await p.locator(".citiesDecal").click();
  await expect(zip).toBeInViewport();
  await routes.getByRole("link", { name: /Photo tips/ }).click();
  await expect(p.getByRole("button", { name: "Show stains" })).toBeInViewport();
  await routes.getByRole("link", { name: /Check your ZIP/ }).click();
  await expect(zip).toBeInViewport();
  await routes.getByRole("link", { name: /Use dimensions/ }).click();
  await expect(p).toHaveURL(/estimate\?path=size/);
  await expect(p.getByLabel("Length (ft)")).toBeEnabled();
});

test("decal clears text, signs fit and finish changes with material", async ({ page: p }) => {
  for (const width of [360, 390, 430, 475, 540, 760, 768, 996, 1280, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    const results = await p.evaluate(() => {
      const decal = document.querySelector<HTMLElement>(".citiesDecal")!;
      const rect = decal.getBoundingClientRect(),
        x = rect.left + rect.width / 2,
        y = rect.top + rect.height / 2;
      const clearance = [".firstAction .btn", ".photoLink", ".pitch p"].flatMap((selector) => {
        const el = document.querySelector(selector)!;
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = selector.includes(".btn")
          ? [el.getBoundingClientRect()]
          : Array.from(range.getClientRects());
        return lines.map(
          (line) =>
            Math.hypot(
              Math.max(line.left - x, 0, x - line.right),
              Math.max(line.top - y, 0, y - line.bottom),
            ) -
            decal.offsetWidth / 2,
        );
      });
      const mark = document.querySelector(".surface .choose")!.getBoundingClientRect();
      return {
        gap: Math.min(...clearance),
        round: Math.abs(mark.width - mark.height),
        fits: [...document.querySelectorAll("main,header,footer,.serviceCopy,.surface")].every(
          (el) => el.scrollWidth <= el.clientWidth + 1,
        ),
      };
    });
    expect(results.gap, "width " + width).toBeGreaterThan(2);
    expect(results.round).toBeLessThan(1);
    expect(results.fits, "width " + width).toBe(true);
  }
  const print = p.locator(".finishPrint");
  const before = await print.innerHTML();
  await p.getByRole("button", { name: "Concrete", exact: true }).click();
  await expect(p.locator(".serviceCopy h3")).toHaveText("Concrete sealing");
  expect(await print.innerHTML()).not.toEqual(before);
  await expect(p.locator(".serviceCopy .btn")).toHaveAttribute("href", "/estimate?material=concrete");
  await p.getByRole("button", { name: "Asphalt", exact: true }).click();
  await expect(p.locator(".serviceCopy .btn")).toHaveAttribute("href", "/estimate?material=asphalt");
  expect(await print.innerHTML()).toEqual(before);
});
test("magnifier stays on the selected texture at the edge of each sample", async ({ page: p }) => {
  await p.setViewportSize({ width: 1280, height: 840 });
  for (const [material, expected] of [
    ["Asphalt", "0%"],
    ["Concrete", "100%"],
  ]) {
    const sample = p.getByRole("button", { name: material, exact: true });
    await sample.scrollIntoViewIfNeeded();
    const box = (await sample.boundingBox())!;
    await p.mouse.move(box.x + box.width - 4, box.y + box.height * 0.47);
    const lens = sample.locator(".lens");
    await expect(lens).toBeVisible();
    const metrics = await lens.evaluate((el) => {
      const style = getComputedStyle(el, "::before");
      return { position: style.backgroundPositionX, x: parseFloat(style.transformOrigin) / el.clientWidth };
    });
    expect(metrics.position).toBe(expected);
    expect(metrics.x).toBeGreaterThan(0.97);
  }
});
