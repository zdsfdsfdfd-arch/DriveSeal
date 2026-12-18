import "server-only";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { db, local, owner, requireOwner, session, sign, equal, Problem, supa } from "./server";

const limit = 10 * 1024 * 1024,
  maxPixels = 50_000_000;
export async function readLimited(req: Request, max = limit) {
  const reader = req.body?.getReader();
  if (!reader) throw new Problem("Missing data.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      throw new Problem("File too large. Choose a photo under 10 MB.", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
function check(w: number, h: number) {
  if (Math.min(w, h) < 120 || Math.max(w, h) > 14000 || w * h > maxPixels)
    throw new Problem("Use a photo at least 120 pixels on each side, up to 50 megapixels.");
}
async function normalize(b: Buffer) {
  try {
    let image: ReturnType<typeof sharp>;
    if (
      b.toString("ascii", 4, 8) === "ftyp" &&
      /^(heic|heix|mif1|hevc|hevx)$/.test(b.toString("ascii", 8, 12))
    ) {
      const heic = (await import("heic-decode")).default;
      const frames = await heic.all({ buffer: b });
      try {
        const { width, height } = frames[0];
        check(width, height);
        const { data } = await frames[0].decode();
        image = sharp(Buffer.from(data.buffer as ArrayBuffer), { raw: { width, height, channels: 4 } });
      } finally {
        frames.dispose();
      }
    } else {
      const magic = b.subarray(0, 12).toString("hex");
      if (!/^(ffd8ff|89504e470d0a1a0a|52494646.{8}57454250)/.test(magic)) throw Error();
      image = sharp(b, { limitInputPixels: maxPixels, failOn: "error" });
      const meta = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format) || Number(meta.pages) > 1) throw Error();
      check(meta.width, meta.height);
      image.autoOrient();
    }
    return await image
      .resize({ width: 2304, height: 2304, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "white" })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new Problem("We couldn’t read that photo. Use a JPEG, PNG, WebP or HEIC image up to 50 MP.");
  }
}
const folder = (scope: string) => (scope === "lead" ? "ds-leads" : "ds-portfolio");
const pathFor = (scope: string, id: string) => join(process.cwd(), ".local", folder(scope), id + ".jpg");
export async function upload(req: Request, portfolio: boolean) {
  if (portfolio) await requireOwner();
  const scope = portfolio ? "portfolio" : "lead";
  const hash = await session(true),
    id = randomUUID(),
    sql = db();
  const bytes = await normalize(await readLimited(req));
  await sql`insert into ds.photos(id,scope,session_hash) values(${id},${scope},${hash})`;
  if (local) {
    await mkdir(join(".local", folder(scope)), { recursive: true });
    await writeFile(pathFor(scope, id), bytes, { flag: "wx" });
  } else {
    const { error } = await supa()
      .storage.from(folder(scope))
      .upload(id + ".jpg", bytes, { contentType: "image/jpeg", upsert: false });
    if (error) throw new Problem("Upload failed. Please try again.", 503);
  }
  await sql`update ds.photos set ready=true where id=${id}`;
  return { id };
}
export function signed(id: string) {
  const expires = Date.now() + 300000;
  return `/api/media?id=${id}&expires=${expires}&sig=${sign(id + ":" + expires)}`;
}
export async function file(q: URLSearchParams, id: string) {
  const [p] =
    await db()`select f.scope,f.session_hash,f.project_id,f.request_id,f.created_at>now()-interval '24 hours' as fresh,
 (j.published and j.permission_at is not null) as public from ds.photos f left join ds.projects j on j.id=f.project_id where f.id=${id} and f.ready`;
  const denied = new Problem("Photo unavailable.", 404);
  if (!p) throw denied;
  if (!p.public) {
    if (p.project_id) {
      await requireOwner();
    } else if (p.request_id) {
      const until = q.get("expires");
      if (
        Number(until) <= Date.now() ||
        !equal(q.get("sig") || "", sign(id + ":" + until)) ||
        !(await owner())
      )
        throw denied;
    } else if (!p.fresh || !equal(await session(), p.session_hash)) throw denied;
  }
  const data = local
    ? await readFile(pathFor(p.scope, id))
    : (
        await supa()
          .storage.from(folder(p.scope))
          .download(id + ".jpg")
      ).data;
  if (!data) throw denied;
  return new Response(data instanceof Blob ? data : new Uint8Array(data), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": p.public ? "public, max-age=60" : "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
export async function cleanup() {
  const sql = db();
  await sql`delete from ds.limits where expires<now()`;
  const rows =
    await sql`select id,scope from ds.photos where project_id is null and request_id is null and created_at<=now()-interval '24 hours' order by created_at limit 100`;
  for (const row of rows) {
    if (local) await rm(pathFor(row.scope, row.id), { force: true });
    else if (
      (
        await supa()
          .storage.from(folder(row.scope))
          .remove([row.id + ".jpg"])
      ).error
    )
      continue;
    await sql`delete from ds.photos where id=${row.id} and project_id is null and request_id is null`;
  }
}
