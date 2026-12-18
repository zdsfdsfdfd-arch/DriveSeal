const { SITE_URL, CRON_SECRET } = process.env;
if (!SITE_URL?.startsWith("https://") || !CRON_SECRET || CRON_SECRET.length < 32)
  throw Error("Set SITE_URL and CRON_SECRET");
const r = await fetch(new URL("/api/worker", SITE_URL), {
  headers: { Authorization: "Bearer " + CRON_SECRET },
  redirect: "error",
  signal: AbortSignal.timeout(55000),
});
if (!r.ok || !(await r.json()).ok) throw Error("Worker failed: " + r.status);
console.log("DriveSeal worker completed");
