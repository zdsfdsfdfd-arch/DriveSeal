import { test, expect, APIRequestContext } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (env.DRIVESEAL_LOCAL !== "1" || env.SITE_URL !== "http://127.0.0.1:3210") throw Error("Local tests only");
const headers = { Origin: env.SITE_URL, "X-DriveSeal": "1" };
const post = (r: APIRequestContext, path: string, data: unknown) =>
  r.post("/api/" + path, { headers, data: data as object });
const login = async (r: APIRequestContext) =>
  expect((await post(r, "login", { email: env.LOCAL_EMAIL, password: env.LOCAL_PASSWORD })).status()).toBe(
    200,
  );
test("HEIC, PNG and WebP normalize to JPEG. Size limits and cross-session rejection", async ({
  request: r,
  playwright,
}) => {
  const bytes = sharp({ create: { width: 256, height: 256, channels: 3, background: "#141720" } });
  const files = [
    readFileSync("tests/fixtures/sample.heic"),
    await bytes.clone().png().toBuffer(),
    await bytes.clone().webp().toBuffer(),
  ];
  for (const f of files) {
    const res = await post(r, "upload", f);
    expect(res.status()).toEqual(200);
    const { id } = await res.json();
    const read = await r.get("/api/media?id=" + id);
    expect(read.status()).toEqual(200);
    const meta = await sharp(await read.body()).metadata();
    expect(meta.format).toEqual("jpeg");
    expect(meta.exif).toBeUndefined();
    if (f === files[0]) {
      expect(meta.width).toEqual(320);
      expect(meta.height).toEqual(480);
      const other = await playwright.request.newContext({ baseURL: env.SITE_URL });
      const base = { zip: "99352", material: "Concrete", measure: { mode: "photo" } };
      const { token } = await (await post(other, "quote", base)).json();
      const bad = await post(other, "submit", {
        ...base,
        idempotency: randomUUID(),
        photos: [{ id, marks: [] }],
        token,
        website: "",
        source: null,
        contact: { channel: "Email", name: "Test", contact: "sample@example.org", time: "" },
      });
      expect(bad.status()).toBe(400);
      await other.dispose();
    }
  }
  expect((await post(r, "upload", await bytes.resize(50).png().toBuffer())).status()).toEqual(400);
  expect((await post(r, "upload", Buffer.alloc(10 * 1024 * 1024 + 1))).status()).toEqual(413);
});
test("unserved ZIP and contact-only review", async ({ page: p }) => {
  await p.goto("/estimate");
  await p.getByLabel("ZIP code").fill("00000");
  await p.getByRole("button", { name: "I’m not sure" }).click();
  await p.getByRole("button", { name: "Check availability" }).click();
  await p.getByRole("button", { name: /Have our team review it/ }).click();
  await p.getByText("Review request").click();
  await expect(p.locator(".price")).not.toContainText("$");
  await p.getByLabel("Name", { exact: true }).fill("Test manual");
  await p.getByLabel("Phone number").fill("5095550100");
  await p.getByText("Send My Request").click();
  await expect(p.locator("h1")).toHaveText(/DS-\d+/);
});
test("confirmed permission required and drafts inaccessible to public", async ({
  request: r,
  playwright,
}) => {
  await login(r);
  const ids = [];
  for (const color of ["#888888", "#151719"]) {
    const b = await sharp({ create: { width: 360, height: 240, channels: 3, background: color } })
      .jpeg()
      .toBuffer();
    ids.push((await (await post(r, "upload?portfolio=1", b)).json()).id);
  }
  const data = {
    op: "project",
    id: null,
    before: ids[0],
    after: ids[1],
    city: "Pasco",
    material: "Asphalt",
    area: null,
    hero: false,
    published: true,
    permission: false,
  };
  expect((await post(r, "admin", data)).status()).toBe(400);
  const visitor = await playwright.request.newContext({ baseURL: env.SITE_URL });
  expect((await visitor.get("/api/media?id=" + ids[0])).status()).toBe(404);
  await visitor.dispose();
});
test("actual rate version changes before delivery, require a second confirmation", async ({ request: r }) => {
  await login(r);
  const { rates } = await (await post(r, "admin", { op: "config" })).json();
  const rate = rates.find((i: { material: string }) => i.material === "Concrete");
  const base = { zip: "99352", material: "Concrete", measure: { mode: "area", area: 1000 } };
  const { token } = await (await post(r, "quote", base)).json();
  const dto = {
    ...base,
    idempotency: randomUUID(),
    photos: [],
    token,
    website: "",
    source: null,
    contact: { channel: "Email", name: "Test rate change", contact: "sample@example.org", time: "" },
  };
  try {
    const rateChange = await post(r, "admin", { ...rate, op: "rates", high: rate.high + 1 });
    expect(rateChange.status()).toBe(200);
    const reply = await (await post(r, "submit", dto)).json();
    expect(reply.id).toBeUndefined();
    expect(reply.updated.price.high).toBe(1000 * (rate.high + 1));
    const accepted = await (await post(r, "submit", { ...dto, token: reply.updated.token })).json();
    expect(accepted.id).toBeTruthy();
  } finally {
    await post(r, "admin", { ...rate, op: "rates" });
  }
});
