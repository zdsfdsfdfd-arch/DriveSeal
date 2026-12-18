import "server-only";
import type postgres from "postgres";
import { z } from "zod";
import { calculate, baseSchema, Entry, Rate, ref, areaOf } from "./domain";
import { db, Problem, sign, session, equal, local, site } from "./server";
type Input = z.infer<typeof baseSchema>;
export async function quote(input: Input, sql: postgres.ISql = db()) {
  const { zip, material, measure } = input;
  const [zone] = await sql`select city from ds.zones where zip=${zip}`;
  const [rate] = await sql<Rate[]>`select * from ds.rates where material=${material} and current_version`;
  const area = areaOf(measure);
  if (area !== null && area < 1) throw new Problem("Enter an area of at least 1 sq ft.");
  const price = calculate(measure, !!zone, rate);
  const city = zone?.city || null;
  return { city, price, token: sign(JSON.stringify([zip, material, city, price])) };
}
export async function save(input: Entry) {
  const hash = await session();
  return db().begin(async (tx) => {
    const key = input.idempotency;
    await tx`select pg_advisory_xact_lock(hashtextextended(${key},1))`;
    const [prior] = await tx`select id from ds.requests where idempotency=${key}`;
    if (prior) return { id: prior.id as number };
    await tx`lock table ds.rates,ds.zones in share mode`;
    const result = await quote(input, tx);
    if (!equal(result.token, input.token)) return { updated: result };
    const { city, price } = result;
    const [batch] = input.source ? await tx`select code from ds.sources where code=${input.source}` : [];
    const [{ id }] =
      await tx`insert into ds.requests(idempotency,zip,city,material,measure,price,contact,rate_id,source)
    values(${key},${input.zip},${city},${input.material},${tx.json(input.measure)},${tx.json(price)},${tx.json(input.contact)},${price.rateId},${batch?.code ?? null}) returning id`;
    for (const [i, p] of input.photos.entries()) {
      const linked =
        await tx`update ds.photos set request_id=${id},position=${i} where id=${p.id} and session_hash=${hash}
      and scope='lead' and ready and request_id is null and created_at>now()-interval '24 hours' returning id`;
      if (!linked.length) throw new Problem("A photo expired. Please remove it and upload it again.");
      for (const [j, m] of p.marks.entries())
        await tx`insert into ds.marks values(${p.id},${j},${m.x},${m.y},${m.kind},${m.note})`;
    }
    await tx`insert into ds.history(request_id,status) values(${id},'New')`;
    await tx`insert into ds.notifications(request_id) values(${id})`;
    return { id: id as number };
  });
}
export async function deliver() {
  const sql = db(),
    { RESEND_API_KEY: key, NOTIFY_FROM: from, OWNER_EMAIL: to } = process.env;
  const fake = local && process.env.SIMULATE_MAIL_FAILURE === "1";
  if (!fake && (local || !key || !from || !to)) {
    await sql`update ds.notifications set delivery='Not configured' where delivery='Pending'`;
    return;
  }
  const rows =
    await sql`update ds.notifications set delivery='Sending',attempts=attempts+1,available_at=now()+interval '5 minutes'
 where request_id in (select request_id from ds.notifications where delivery not in ('Sent','Failed') and available_at<=now() order by available_at limit 8 for update skip locked) returning *`;
  await Promise.all(
    rows.map(async (row) => {
      const id = row.request_id,
        num = ref(id);
      let ok = false;
      try {
        if (!fake) {
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + key,
              "Content-Type": "application/json",
              "Idempotency-Key": "drive-" + sign(site + ":" + id),
            },
            body: JSON.stringify({
              from,
              to: [to],
              subject: "New DriveSeal request " + num,
              text: `New request ${num}\n${site}/admin?id=${id}`,
            }),
            signal: AbortSignal.timeout(9000),
          });
          ok = response.ok;
        }
      } catch {}
      await sql`update ds.notifications set delivery=${ok ? "Sent" : row.attempts >= 6 ? "Failed" : "Retry pending"},
   available_at=now()+(${Math.pow(3, row.attempts - 1)}::int * interval '1 minute') where request_id=${id}`;
    }),
  );
}
