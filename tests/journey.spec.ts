import { test, expect, Page, APIRequestContext } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (env.DRIVESEAL_LOCAL !== "1" || env.SITE_URL !== "http://127.0.0.1:3210") throw Error("Local tests only");
const headers = { Origin: env.SITE_URL, "X-DriveSeal": "1" };
const post = (r: APIRequestContext, path: string, data: unknown) =>
  r.post("/api/" + path, { headers, data: data as object });
const btn = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
async function owner(p: Page) {
  await p.goto("/admin");
  await p.getByLabel("Email address").fill(env.LOCAL_EMAIL!);
  await p.getByLabel("Password").fill(env.LOCAL_PASSWORD!);
  await btn(p, "Sign in").click();
  await expect(p.getByRole("heading", { name: "Requests" })).toBeVisible();
}
async function submit(p: Page, name: string) {
  await p.getByLabel("Name", { exact: true }).fill(name);
  await btn(p, "Email").click();
  await p.getByLabel("Email address").fill("test@example.org");
  await btn(p, "Send My Request").click();
  await expect(p.locator("h1")).toHaveText(/DS-\d+/);
  return (await p.locator("h1").innerText()).trim();
}
async function fits(p: Page) {
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}
for (const w of [360, 390, 768, 1440])
  test("responsive " + w, async ({ page: p }) => {
    await p.setViewportSize({ width: w, height: 844 });
    await p.goto("/");
    await fits(p);
    const slider = p.getByRole("slider");
    expect((await slider.boundingBox())!.y).toBeLessThan(844);
    await expect(slider).toHaveAttribute("aria-valuenow", "45");
    await slider.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuenow", "50");
    await btn(p, "Show after").click();
    await expect(slider).toHaveAttribute("aria-valuenow", "0");
    await p.getByRole("button", { name: "Concrete", exact: true }).click();
    await p.getByText("Get My Concrete Estimate").click();
    await expect(btn(p, "Concrete")).toHaveAttribute("aria-pressed", "true");
    await fits(p);
  });
test("home → two sections → owner, failed email, replay and status", async ({ page: p, request }) => {
  await p.goto("/");
  await p.locator(".pitch .btn").click();
  await p.getByLabel("ZIP code").fill("99301");
  await btn(p, "Asphalt").click();
  await btn(p, "Continue").click();
  await btn(p, "I know the size").click();
  await btn(p, "Add a section").click();
  for (const [i, l, w] of [
    [0, 20, 30],
    [1, 8, 10],
  ]) {
    await p.getByLabel("Length (ft)").nth(i).fill(String(l));
    await p.getByLabel("Width (ft)").nth(i).fill(String(w));
  }
  await expect(p.locator(".plan strong")).toHaveText("680 sq ft");
  await expect(p.locator(".price")).toContainText("$170 – $272");
  await fits(p);
  await btn(p, "Review request").click();
  await expect(p.locator(".summary .plan strong")).toHaveText("680 sq ft");
  const svg = await p.locator(".plan svg").innerHTML();
  await p.getByLabel("Name", { exact: true }).fill("Test Owner");
  await btn(p, "Edit details").click();
  await btn(p, "Review request").click();
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue("Test Owner");
  const sent = p.waitForRequest("**/api/submit");
  const number = await submit(p, "Test Owner");
  const replay = await post(request, "submit", (await sent).postDataJSON());
  expect((await replay.json()).id).toEqual(Number(number.slice(3)));
  await owner(p);
  await p.locator(".inboxRow").filter({ hasText: number }).click();
  await expect(p.locator(".plan strong")).toHaveText("680 sq ft");
  expect(await p.locator(".plan svg").innerHTML()).toEqual(svg);
  await expect(p.getByText(/Retry pending|Failed/)).toBeVisible();
  await fits(p);
  await p.getByRole("combobox", { name: "Status" }).selectOption("Reviewing");
  await p.getByLabel("Private notes").fill("Test note");
  await btn(p, "Save request").click();
  await expect(p.getByText(/PT · Reviewing/)).toBeVisible();
  await expect(p.getByLabel("Private notes")).toHaveValue("Test note");
});
test("sign → EXIF rotation → move pin → same owner photo, source, privacy", async ({ page: p, request }) => {
  await p.goto("/s/demo");
  await p.getByText("Take a photo").click();
  const buffer = await sharp({ create: { width: 700, height: 425, channels: 3, background: "#78746a" } })
    .composite([
      {
        input: Buffer.from(
          '<svg width="700" height="425"><circle cx="210" cy="319" r="25" fill="yellow"/></svg>',
        ),
      },
    ])
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  await expect(p.locator("input[type=file]")).toBeEnabled();
  await p.locator("input[type=file]").setInputFiles({ name: "test.jpg", mimeType: "image/jpeg", buffer });
  const image = p.locator(".photoBox img");
  await expect(image).toBeVisible();
  const src = (await image.getAttribute("src"))!;
  const before = await p.request.get(src);
  const meta = await sharp(await before.body()).metadata();
  expect([meta.width, meta.height, meta.exif]).toEqual([425, 700, undefined]);
  expect((await request.get(src)).status()).toBe(404);
  const box = (await image.boundingBox())!;
  await image.click({ position: { x: box.width * 0.25, y: box.height * 0.3 } });
  await btn(p, "Crack").click();
  await p.getByLabel("Comment (optional)").fill("Test spot");
  await p.locator(".pin").press("ArrowRight");
  await btn(p, "Continue").click();
  await p.getByLabel("ZIP code").fill("00000");
  await btn(p, "I’m not sure").click();
  await btn(p, "Check availability").click();
  await expect(p.locator(".price")).toContainText("Have our team review it");
  const pos = await p.locator(".pin").getAttribute("style");
  const num = await submit(p, "Test Photo");
  await p.setViewportSize({ width: 1440, height: 960 });
  await owner(p);
  await p.locator(".inboxRow").filter({ hasText: num }).click();
  await expect(p.getByText("Test spot", { exact: false })).toBeVisible();
  await expect(p.locator(".pin")).toHaveAttribute("style", pos!);
  await expect(p.getByText(/Sign demo/)).toBeVisible();
  const signed = (await image.getAttribute("src"))!;
  expect(signed).toContain("sig=");
  expect((await request.get(signed)).status()).toBe(404);
  const after = await p.request.get(signed);
  expect((await after.body()).equals(await before.body())).toBe(true);
  await btn(p, "Signs").click();
  await expect(p.getByText(/[1-9]\d* opens · [1-9]\d* requests/)).toBeVisible();
});
test("non-owner and fake file blocked", async ({ request }) => {
  expect((await post(request, "login", { email: "nobody@example.org", password: "invalid" })).status()).toBe(
    401,
  );
  expect((await post(request, "admin", { op: "config" })).status()).toBe(401);
  expect((await post(request, "upload", Buffer.from("not an image"))).status()).toBe(400);
  expect((await request.get("/api/worker")).status()).toBe(401);
});
test("concurrent duplicate + stale rate + forged price ignored", async ({ request: r }) => {
  const base = { zip: "99301", material: "Asphalt", measure: { mode: "area", area: 680 } };
  const { token } = await (await post(r, "quote", base)).json();
  const dto = {
    ...base,
    token,
    price: { low: 1, high: 1 },
    source: null,
    website: "",
    photos: [],
    contact: { name: "Test Replay", channel: "Text", contact: "5095550100", time: "" },
    idempotency: randomUUID(),
  };
  const changed = await (await post(r, "submit", { ...dto, token: "old" })).json();
  expect(changed.updated.price.low).toBe(17000);
  const answers = await Promise.all([1, 2, 3].map(async () => (await post(r, "submit", dto)).json()));
  expect(answers[0].id).toBeTruthy();
  expect(new Set(answers.map((x) => x.id)).size).toBe(1);
  await post(r, "login", { email: env.LOCAL_EMAIL, password: env.LOCAL_PASSWORD });
  const { job } = await (await post(r, "admin", { op: "detail", id: answers[0].id })).json();
  expect(job.price.high).toBe(27200);
  expect((await r.get("/api/qr?code=demo")).status()).toBe(400);
});
