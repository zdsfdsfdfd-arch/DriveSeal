import test from "node:test";
import assert from "node:assert/strict";
import { publicOrigin, signSvg } from "../lib/qr";
import sharp from "sharp";
import jsQR from "jsqr";
test("print URLs reject local and temporary destinations", async () => {
  for (const url of [
    "",
    "http://localhost:3210",
    "https://127.0.0.1",
    "https://app.localhost",
    "http://driveseal.com",
    "https://preview.test",
    "https://example.com",
  ]) {
    assert.equal(publicOrigin(url), null);
    await assert.rejects(signSvg(url, "demo"));
  }
});
test("SVG sign scans to the configured HTTPS route", async () => {
  const url = "https://driveseal-qr-fixture.org";
  const svg = await signSvg(url, "batch47");
  const pixels = await sharp(Buffer.from(svg)).resize(720, 720).ensureAlpha().raw().toBuffer();
  assert.equal(jsQR(new Uint8ClampedArray(pixels), 720, 720)?.data, url + "/s/batch47");
});
