import "server-only";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { defaults, Project, Settings } from "./domain";
import { publicOrigin } from "./qr";
export const local =
  (process.env.NODE_ENV !== "production" || process.env.DRIVESEAL_PREVIEW_ONLY === "1") &&
  process.env.DRIVESEAL_LOCAL === "1" &&
  process.env.SITE_URL === "http://127.0.0.1:3210" &&
  process.env.DATABASE_URL?.includes("@127.0.0.1:55472/postgres") === true;
export const site = (process.env.SITE_URL || "").replace(/\/+$/, "");
export const printUrl = local ? null : publicOrigin(site);
const globalDB = globalThis as typeof globalThis & { driveDb?: postgres.Sql };
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url || (!local && (!printUrl || process.env.DRIVESEAL_LOCAL === "1")))
    throw new Problem("Service is temporarily unavailable. Please try again later.", 503);
  return (globalDB.driveDb ??= postgres(url, {
    max: 5,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 7,
    ssl: local
      ? false
      : {
          rejectUnauthorized: true,
          ...(process.env.DB_CA_BASE64
            ? { ca: Buffer.from(process.env.DB_CA_BASE64, "base64").toString() }
            : {}),
        },
  }));
}
export const supa = (auth = false) =>
  createClient(
    process.env.SUPABASE_URL!,
    auth ? process.env.SUPABASE_ANON_KEY! : process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
export function sign(value: string) {
  const key = process.env.APP_SECRET;
  if (!key || key.length < 32) throw new Problem("Service is not configured.", 503);
  return createHmac("sha256", key).update(value).digest("hex");
}
export function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return !!x.length && x.length === y.length && timingSafeEqual(x, y);
}
const options = { httpOnly: true, secure: !local, sameSite: "lax" as const, path: "/" };
export async function session(create = false) {
  const jar = await cookies();
  let value = jar.get("ds_upload")?.value;
  if (!value && create) {
    value = randomUUID();
    jar.set("ds_upload", value, { ...options, maxAge: 86400 });
  }
  return value ? sign("upload:" + value) : "";
}
export async function owner() {
  const token = (await cookies()).get("ds_owner")?.value;
  if (!token) return false;
  if (local) {
    const [until, mac] = token.split(".");
    return Number(until) > Date.now() && equal(mac || "", sign("local:" + until));
  }
  const { data, error } = await supa(true).auth.getUser(token);
  return !error && data.user?.app_metadata?.role === "owner";
}
export async function requireOwner() {
  if (!(await owner())) throw new Problem("Sign in with an owner account.", 401);
}
export async function login(email: string, password: string) {
  let token = "",
    age = 28800;
  if (local) {
    if (equal(email, process.env.LOCAL_EMAIL || "") && equal(password, process.env.LOCAL_PASSWORD || "")) {
      const until = Date.now() + age * 1000;
      token = until + "." + sign("local:" + until);
    }
  } else {
    const { data, error } = await supa(true).auth.signInWithPassword({ email, password });
    if (!error && data.user?.app_metadata?.role === "owner" && data.session) {
      token = data.session.access_token;
      age = data.session.expires_in;
    }
  }
  if (!token) throw new Problem("Check your credentials or owner access.", 401);
  (await cookies()).set("ds_owner", token, { ...options, maxAge: age, sameSite: "strict" });
}
export async function limit(req: Request, action: string, max: number) {
  const h = process.env.TRUSTED_IP_HEADER;
  const ip = h ? req.headers.get(h)?.split(",")[0]?.trim() : null;
  const sql = db(),
    key = sign("limit:" + action + ":" + (ip || "fallback"));
  const [bucket] =
    await sql`insert into ds.limits(key,hits,expires) values(${key},1,now()+interval '10 minutes')
 on conflict(key) do update set hits=case when ds.limits.expires<now() then 1 else ds.limits.hits+1 end,
 expires=case when ds.limits.expires<now() then now()+interval '10 minutes' else ds.limits.expires end returning hits`;
  if (bucket.hits > max) throw new Problem("Too many requests. Please try again in a few minutes.", 429);
}
export async function settings(): Promise<Settings> {
  const [s] = await db()`select contents from ds.settings`;
  return s?.contents ?? defaults;
}
export async function published() {
  return db()<
    Project[]
  >`select id,city,material,area,before_id,after_id,published,hero from ds.projects where published and permission_at is not null order by created_at desc`;
}
