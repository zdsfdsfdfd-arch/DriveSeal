import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import Embedded from "embedded-postgres";
import postgres from "postgres";
import { parseEnv } from "node:util";

const random = () => randomBytes(32).toString("hex");
const envPath = ".env.local";
if (!fs.existsSync(envPath))
  fs.writeFileSync(
    envPath,
    `DRIVESEAL_LOCAL=1
SITE_URL=http://127.0.0.1:3210
DATABASE_URL=postgres://postgres:${random()}@127.0.0.1:55472/postgres
LOCAL_EMAIL=owner@driveseal.test
LOCAL_PASSWORD=${random().slice(0, 16)}
APP_SECRET=${random()}
CRON_SECRET=${random()}
SIMULATE_MAIL_FAILURE=1
`,
    { mode: 0o600, flag: "wx" },
  );
const env = parseEnv(fs.readFileSync(envPath, "utf8"));
if (
  env.DRIVESEAL_LOCAL !== "1" ||
  !/^postgres:\/\/postgres:[a-f0-9]+@127\.0\.0\.1:55472\/postgres$/.test(env.DATABASE_URL) ||
  env.SITE_URL !== "http://127.0.0.1:3210"
)
  throw Error("Local mode requires its own generated .env.local");
const folder = path.resolve(".local/db");
const db = new Embedded({
  databaseDir: folder,
  user: "postgres",
  password: new URL(env.DATABASE_URL).password,
  port: 55472,
  authMethod: "scram-sha-256",
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-h", "127.0.0.1"],
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (m) => {
    if (/FATAL|ERROR/.test(m)) console.error(m);
  },
});
if (!fs.existsSync(path.join(folder, "PG_VERSION"))) await db.initialise();
await db.start();
const sql = postgres(env.DATABASE_URL);
if (!(await sql`select to_regclass('ds.requests') as t`)[0].t) {
  await sql.file("supabase/migrations/001_driveseal.sql");
  await sql`insert into ds.zones values ('99301','Pasco'),('99336','Kennewick'),('99352','Richland')`;
  await sql`insert into ds.rates(material,low,high,minimum,active) values ('Asphalt',25,40,15000,true),('Concrete',40,60,22000,true)`;
  await sql`insert into ds.sources(code,label) values ('demo','Test signs')`;
}
if (!(await sql`select to_regclass('ds.messages') as t`)[0].t) {
  await sql.file("supabase/migrations/002_messages.sql");
}
if (!(await sql`select to_regclass('ds.site_pages') as t`)[0].t) {
  await sql.file("supabase/migrations/003_pages.sql");
}
await sql.end();
console.log("DriveSeal | LOCAL TEST DATA ONLY |", env.SITE_URL, "| Owner credentials in .env.local");
const prod = process.argv.includes("--built");
const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    ...(prod ? ["start"] : ["dev", "--webpack"]),
    "-H",
    "127.0.0.1",
    "-p",
    "3210",
  ],
  {
    stdio: "inherit",
    env: { ...process.env, ...env, NEXT_TELEMETRY_DISABLED: "1", DRIVESEAL_PREVIEW_ONLY: "1" },
  },
);
const worker = setInterval(
  () =>
    fetch(env.SITE_URL + "/api/worker", { headers: { Authorization: "Bearer " + env.CRON_SECRET } }).catch(
      () => {},
    ),
  60000,
);
app.on("close", async (code) => {
  clearInterval(worker);
  await db.stop();
  process.exitCode = code ?? 1;
});
