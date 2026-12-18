import "server-only";
import { editPage, ownerPages, pageAction } from "./pageStore";
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { stages } from "./domain";
import { db, local, printUrl, Problem, settings, session } from "./server";
import { signed } from "./files";
const text = (n: number) => z.string().trim().min(1).max(n);
const material = z.enum(["Asphalt", "Concrete"]);
const id = z.number().int().positive(),
  cents = z.number().int().min(0).max(1000000000);
const actions = z.discriminatedUnion("op", [
  z.object({ op: z.literal("pages") }),
  pageAction,
  z.object({ op: z.literal("messages"), offset: z.number().int().nonnegative(), resolved: z.boolean() }),
  z.object({ op: z.literal("resolveMessage"), id, resolved: z.boolean() }),
  z.object({ op: z.literal("deleteMessage"), id }),
  z.object({ op: z.literal("config") }),
  z.object({
    op: z.literal("list"),
    search: z.string().max(120),
    status: z.enum(stages).or(z.literal("")),
    offset: z.number().int().nonnegative().default(0),
  }),
  z.object({ op: z.literal("detail"), id }),
  z.object({ op: z.literal("retry"), id }),
  z.object({
    op: z.literal("update"),
    id,
    status: z.enum(stages),
    notes: z.string().max(8000),
    confirmed: cents.nullable(),
    scheduled: z.iso.date().nullable(),
  }),
  z.object({
    op: z.literal("settings"),
    settings: z.object({
      email: z.email().or(z.literal("")),
      phone: z
        .string()
        .regex(/^[0-9 +().-]{7,28}$/)
        .or(z.literal("")),
      faq: z
        .array(z.object({ q: text(180), a: text(1200) }))
        .min(1)
        .max(40),
    }),
  }),
  z.object({
    op: z.literal("rates"),
    material,
    low: cents.min(1).max(100000),
    high: cents.min(1).max(100000),
    minimum: cents,
    active: z.boolean(),
  }),
  z.object({
    op: z.literal("zones"),
    zones: z.array(z.object({ zip: z.string().regex(/^\d{5}$/), city: text(70) })).max(500),
  }),
  z.object({ op: z.literal("batch"), label: text(80), project: z.uuid().nullable() }),
  z.object({
    op: z.literal("project"),
    id: z.uuid().nullable(),
    material,
    city: text(70),
    area: id.max(25000000).nullable(),
    before: z.uuid(),
    after: z.uuid(),
    permission: z.boolean(),
    published: z.boolean(),
    hero: z.boolean(),
  }),
]);
export async function manage(raw: unknown) {
  const d = actions.parse(raw),
    sql = db();
  switch (d.op) {
    case "pages":
      return ownerPages();
    case "editPage":
      return editPage(d);
    case "messages":
      return await sql`select id,topic,email,body,created_at,resolved from ds.messages where resolved=${d.resolved} order by id desc limit 21 offset ${d.offset}`;
    case "resolveMessage":
      await sql`update ds.messages set resolved=${d.resolved} where id=${d.id}`;
      return { ok: true };
    case "deleteMessage":
      await sql`delete from ds.messages where id=${d.id}`;
      return { ok: true };
    case "config":
      return {
        settings: await settings(),
        rates: await sql`select * from ds.rates where current_version`,
        zones: await sql`select * from ds.zones order by zip`,
        projects: await sql`select * from ds.projects order by created_at desc`,
        batches:
          await sql`select s.*,(select count(*)::int from ds.requests where source=s.code) as leads from ds.sources s order by s.created_at desc`,
        printUrl,
        local,
      };
    case "list": {
      const query = "%" + d.search.replace(/^DS-0*/i, "") + "%";
      return await sql`select r.id,r.created_at,zip,city,material,price,source,status,contact,delivery from ds.requests r join ds.notifications n on r.id=n.request_id
    where (${d.status}='' or status=${d.status}) and concat_ws(' ',r.id,zip,city,contact->>'name',contact->>'contact',material,source) ilike ${query}
    order by r.created_at desc limit 51 offset ${d.offset}`;
    }
    case "detail": {
      const [job] =
        await sql`select r.*,n.delivery,n.attempts,to_char(r.scheduled,'YYYY-MM-DD') as schedule_text from ds.requests r join ds.notifications n on n.request_id=r.id where r.id=${d.id}`;
      if (!job) throw new Problem("Request not found.", 404);
      const photos = await sql`select id from ds.photos where request_id=${d.id} order by position`;
      return {
        job: { ...job, scheduled: job.schedule_text },
        history: await sql`select status,created_at from ds.history where request_id=${d.id} order by id`,
        photos: await Promise.all(
          photos.map(async (p) => ({
            id: p.id,
            url: signed(p.id),
            marks: await sql`select x,y,kind,note from ds.marks where photo_id=${p.id} order by position`,
          })),
        ),
      };
    }
    case "retry":
      await sql`update ds.notifications set delivery='Pending',attempts=0,available_at=now() where request_id=${d.id} and delivery in ('Retry pending','Failed','Not configured')`;
      break;
    case "update":
      await sql.begin(async (tx) => {
        const [j] = await tx`select status from ds.requests where id=${d.id} for update`;
        if (!j) throw new Problem("Request not found.");
        await tx`update ds.requests set status=${d.status},notes=${d.notes},confirmed=${d.confirmed},scheduled=${d.scheduled} where id=${d.id}`;
        if (j.status !== d.status)
          await tx`insert into ds.history(request_id,status) values(${d.id},${d.status})`;
      });
      break;
    case "settings":
      await sql`insert into ds.settings(contents) values(${sql.json(d.settings)}) on conflict(singleton) do update set contents=excluded.contents`;
      break;
    case "rates":
      if (d.high < d.low) throw new Problem("The upper rate must be at least the lower rate.");
      await sql.begin(async (tx) => {
        await tx`lock table ds.rates in share row exclusive mode`;
        await tx`update ds.rates set current_version=false where material=${d.material} and current_version`;
        await tx`insert into ds.rates(material,low,high,minimum,active) values(${d.material},${d.low},${d.high},${d.minimum},${d.active})`;
      });
      break;
    case "zones":
      if (new Set(d.zones.map((z) => z.zip)).size !== d.zones.length)
        throw new Problem("Remove duplicate ZIP codes.");
      await sql.begin(async (tx) => {
        await tx`lock table ds.zones in share row exclusive mode`;
        await tx`delete from ds.zones`;
        if (d.zones.length) await tx`insert into ds.zones ${tx(d.zones, "zip", "city")}`;
      });
      break;
    case "batch": {
      if (d.project && !(await sql`select 1 from ds.projects where id=${d.project} and published`).length)
        throw new Problem("Choose a published project.");
      const code = randomBytes(5).toString("hex");
      await sql`insert into ds.sources(code,label,project_id) values(${code},${d.label},${d.project})`;
      return { code };
    }
    case "project": {
      if (d.published && !d.permission) throw new Problem("Confirm permission before publishing.");
      if (d.before === d.after) throw new Problem("Select two different photos.");
      const hash = await session(),
        pid = d.id || randomUUID();
      await sql.begin(async (tx) => {
        if (d.id) {
          const [project] = await tx`select * from ds.projects where id=${pid} for update`;
          if (!project || project.before_id !== d.before || project.after_id !== d.after)
            throw new Problem("For a different pair, create a new project.");
        }
        if (d.published && d.hero) await tx`update ds.projects set hero=false where hero`;
        await tx`insert into ds.projects(id,city,material,area,before_id,after_id,published,hero,permission_at)
    values(${pid},${d.city},${d.material},${d.area},${d.before},${d.after},${d.published},${d.hero && d.published},case when ${d.permission} then now() end)
    on conflict(id) do update set city=excluded.city,material=excluded.material,area=excluded.area,published=excluded.published,hero=excluded.hero,permission_at=excluded.permission_at`;
        if (!d.id) {
          const rows =
            await tx`update ds.photos set project_id=${pid} where id in (${d.before},${d.after}) and scope='portfolio' and session_hash=${hash} and ready and project_id is null and created_at>now()-interval '24 hours' returning id`;
          if (rows.length !== 2) throw new Problem("Upload both photos in this session.");
        }
      });
      break;
    }
  }
  return { ok: true };
}
