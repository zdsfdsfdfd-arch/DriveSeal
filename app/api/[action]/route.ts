import { livePages } from "@/lib/pageStore";
import { topics } from "@/lib/topics";
import { after, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { signSvg } from "@/lib/qr";
import { site, local, db, requireOwner, login, limit, Problem, printUrl, equal } from "@/lib/server";
import { baseSchema, submitSchema } from "@/lib/domain";
import { save, quote, deliver } from "@/lib/requests";
import { manage } from "@/lib/manage";
import { upload, file, cleanup, readLimited } from "@/lib/files";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ action: string }> };
function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
function fail(e: unknown) {
  if (e instanceof Problem) return json({ error: e.message }, e.status);
  if (e instanceof z.ZodError || e instanceof SyntaxError)
    return json({ error: "Check your entries and contact details, then try again." }, 400);
  console.error("DriveSeal operation failed", e instanceof Error ? e.name : "Error");
  return json({ error: "We couldn’t complete that request. Please try again." }, 503);
}
export async function POST(req: NextRequest, ctx: Context) {
  try {
    const { action } = await ctx.params;
    if (
      !site ||
      !(
        req.headers.get("origin") === site ||
        (local && req.headers.get("origin") === "http://localhost:3210")
      ) ||
      req.headers.get("x-driveseal") !== "1"
    )
      throw new Problem("Invalid request origin.", 403);
    if (action === "admin") await requireOwner();
    if (action === "upload") {
      await limit(req, action, 35);
      return json(await upload(req, req.nextUrl.searchParams.get("portfolio") === "1"));
    }
    const data = JSON.parse((await readLimited(req, 96000)).toString());
    switch (action) {
      case "login": {
        await limit(req, action, 12);
        const { email, password } = z
          .object({ email: z.email(), password: z.string().min(1).max(256) })
          .parse(data);
        await login(email, password);
        return json({ ok: true });
      }
      case "logout":
        (await cookies()).delete("ds_owner");
        return json({ ok: true });
      case "admin": {
        const result = await manage(data);
        if (data.op === "retry") after(deliver);
        return json(result);
      }
      case "message": {
        await limit(req, action, 12);
        const { key, topic, email, body } = z
          .object({
            key: z.uuid(),
            topic: z.enum(topics),
            email: z.email().max(180),
            body: z
              .string()
              .trim()
              .min(1)
              .max(2000)
              .refine((value) => !value.includes("\0")),
            website: z.literal(""),
          })
          .parse(data);
        await db()`insert into ds.messages(dedupe,topic,email,body) values(${key},${topic},${email},${body}) on conflict(dedupe) do nothing`;
        return json({ ok: true });
      }
      case "area": {
        await limit(req, action, 60);
        const { zip } = baseSchema.pick({ zip: true }).parse(data);
        const [area] = await db()`select city from ds.zones where zip=${zip}`;
        return json({ city: area?.city ?? null });
      }
      case "quote":
        await limit(req, action, 240);
        return json(await quote(baseSchema.parse(data)));
      case "submit": {
        await limit(req, action, 25);
        const result = await save(submitSchema.parse(data));
        if (result.id) after(deliver);
        return json(result);
      }
      default:
        throw new Problem("Not found.", 404);
    }
  } catch (e) {
    return fail(e);
  }
}
export async function GET(req: NextRequest, ctx: Context) {
  try {
    const { action } = await ctx.params,
      q = req.nextUrl.searchParams;
    if (action === "pages") {
      const work =
        await db()`select 1 from ds.projects where published and permission_at is not null limit 1`;
      return json(await livePages(!!work.length));
    }
    if (action === "worker") {
      const secret = process.env.CRON_SECRET;
      if (!secret || secret.length < 32 || !equal(req.headers.get("authorization") || "", "Bearer " + secret))
        throw new Problem("Unauthorized.", 401);
      await Promise.all([deliver(), cleanup()]);
      return json({ ok: true });
    }
    if (action === "media") return await file(q, z.uuid().parse(q.get("id")));
    if (action === "qr") {
      await requireOwner();
      if (!printUrl) throw new Problem("Configure a public HTTPS domain to print QR codes.");
      const code = z
        .string()
        .regex(/^[\w-]{4,24}$/)
        .parse(q.get("code"));
      if (!(await db()`select code from ds.sources where code=${code}`).length)
        throw new Problem("Unknown sign.", 404);
      const svg = await signSvg(printUrl, code);
      return new Response(svg, {
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "no-store",
          "Content-Disposition": `attachment; filename="DriveSeal-${code}.svg"`,
        },
      });
    }
    throw new Problem("Not found.", 404);
  } catch (e) {
    return fail(e);
  }
}
