import { SiteLinks } from "@/components/SiteLinks";
import { Top } from "@/components/Brand";
import { local } from "@/lib/server";
import Estimate from "./Estimate";
export const metadata = { title: "Get My Estimate" };
export default async function EstimatePage({
  searchParams,
}: {
  searchParams: Promise<{
    material?: string;
    path?: string;
    source?: string;
    zip?: string;
    spot?: string;
    area?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <div className="sitePage">
      <Top />
      <main className="flow">
        <Estimate
          initialZip={params.zip}
          initialArea={params.area}
          spot={params.spot}
          start={params.path}
          surface={params.material}
          source={params.source}
          local={local}
        />
      </main>
      <SiteLinks keepForm />
    </div>
  );
}
