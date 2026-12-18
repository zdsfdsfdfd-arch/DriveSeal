import { SiteLinks } from "@/components/SiteLinks";
import { db } from "@/lib/server";
import { notFound } from "next/navigation";
import { Camera, Ruler } from "lucide-react";
import { Top } from "@/components/Brand";
import Compare from "@/components/Compare";
export const dynamic = "force-dynamic";
export const metadata = { title: "Want a finish like this?", robots: { index: false, follow: false } };
export default async function Sign({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[\w-]{4,24}$/.test(code)) notFound();
  const sql = db();
  const [s] = await sql`update ds.sources set opens=opens+1 where code=${code} returning project_id`;
  if (!s) notFound();
  const [pair] = s.project_id
    ? await sql<
        import("@/lib/domain").Project[]
      >`select * from ds.projects where id=${s.project_id} and published and permission_at is not null`
    : [];
  const to = "/estimate?source=" + code + (pair ? "&material=" + pair.material.toLowerCase() : "") + "&path=";
  return (
    <div className="sitePage">
      <Top />
      <main className="flow signPage stack">
        <p className="eyebrow">
          <i />
          Driveway sealing / Tri-Cities, WA
        </p>
        <h1>Want a finish like this?</h1>
        <p>Show us your driveway or tell us how big it is. We’ll review the details with you.</p>
        <div className="paths">
          <a className="btn" href={to + "photo"}>
            <Camera />
            Take a photo
          </a>
          <a className="btn" href={to + "size"}>
            <Ruler />
            Enter dimensions
          </a>
        </div>
        <Compare pair={pair} />
      </main>
      <SiteLinks />
    </div>
  );
}
