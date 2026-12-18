import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { isPage, pageNames, type PageCopy, type PagePath } from "@/lib/content";
import { livePage, fallbackPage } from "@/lib/pageStore";
import { local, settings, published, db } from "@/lib/server";
import { defaults, type Project, type Zone } from "@/lib/domain";
import { Header, Footer } from "@/components/SiteFrame";
import { CTA } from "@/components/Brand";
import { Inspection, Availability } from "@/components/Interactive";
import { ToolPrint } from "@/components/Signs";
import { Steps, Bridge } from "@/components/Print";
import { CityList, PageMotion, QuestionSearch, QuickPrice } from "@/components/PageTools";
import Compare from "@/components/Compare";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ path: string[] }> };
const read = cache(async (key: string) => {
  if (!isPage(key)) notFound();
  const [page, projects, info] = await Promise.all([
    livePage(key).catch(() => fallbackPage(key)),
    published().catch(() => []),
    settings().catch(() => defaults),
  ]);
  if (key === "work" && !projects.length) notFound();
  return { key, page, projects, info };
});
export async function generateMetadata({ params }: Props) {
  const { page, key } = await read((await params).path.join("/"));
  return { title: pageNames[key] + " | Tri-Cities, WA", description: page.intro };
}
function Crumbs({ path }: { path: PagePath }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link href="/">Home</Link>
      <ChevronRight size={15} aria-hidden />
      {path.startsWith("services/") && (
        <>
          <Link href="/services">Services</Link>
          <ChevronRight size={15} aria-hidden />
        </>
      )}
      <span aria-current="page">{pageNames[path]}</span>
    </nav>
  );
}
function Heading({ page }: { page: PageCopy }) {
  return (
    <div className="topicHeading">
      <h1>{page.headline}</h1>
      <p>{page.intro}</p>
    </div>
  );
}
function ServiceChoices({ page }: { page: PageCopy }) {
  return (
    <>
      <Heading page={page} />
      <div className="serviceOptions">
        {(["asphalt", "concrete"] as const).map((material) => (
          <Link key={material} href={"/services/" + material} className={"materialArt " + material}>
            <span className="materialName">{pageNames[`services/${material}`]}</span>
            <span className="serviceArrow">
              <ArrowUpRight size={32} aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
function Portfolio({ projects }: { projects: Project[] }) {
  return (
    <div className="work portfolioList">
      {projects.map((p) => (
        <article key={p.id}>
          <Compare pair={p} />
          <div>
            <h2>
              {p.city} · {p.material}
              {p.area ? " · " + p.area.toLocaleString("en-US") + " sq ft" : ""}
            </h2>
            <CTA href={"/estimate?material=" + p.material.toLowerCase()}>
              Get an estimate for a driveway like this
            </CTA>
          </div>
        </article>
      ))}
    </div>
  );
}
async function Locations({ page }: { page: PageCopy }) {
  const rows = await db()<Zone[]>`select city,zip from ds.zones order by city,zip`.catch(() => []);
  const grouped = new Map<string, string[]>();
  rows.forEach(({ city, zip }) => grouped.set(city, [...(grouped.get(city) ?? []), zip]));
  return (
    <>
      <section className="region">
        <div className="regionContent pad">
          <h1>{page.headline}</h1>
          <div>
            <p>{page.intro}</p>
            <Availability local={local} />
          </div>
        </div>
        <Bridge />
      </section>
      {!!rows.length && (
        <section className="areaDirectory">
          <h2>{local ? "Test ZIP codes" : "Browse by city"}</h2>
          <CityList cities={Array.from(grouped, ([city, zips]) => ({ city, zips }))} />
        </section>
      )}
    </>
  );
}
const contact: Record<PagePath, [string, string]> = {
  services: ["/estimate?path=photo&material=unsure", "Send a photo"],
  "services/asphalt": ["/estimate?material=asphalt", "Get My Asphalt Estimate"],
  "services/concrete": ["/estimate?material=concrete", "Get My Concrete Estimate"],
  "how-it-works": ["/estimate", "Get My Estimate"],
  "photo-guide": ["/estimate?path=photo", "Start with photos"],
  "service-area": ["/estimate", "Check availability"],
  faq: ["/contact", "Contact DriveSeal"],
  work: ["/estimate", "Get My Estimate"],
};
export default async function PublicPage({ params }: Props) {
  const { key, page, info, projects } = await read((await params).path.join("/"));
  const material = key === "services/asphalt" ? "Asphalt" : key === "services/concrete" ? "Concrete" : null;
  const matches = material ? projects.filter((p) => p.material === material) : [];
  const [href, label] = contact[key];
  return (
    <div id="home" className="topicPage" data-path={key}>
      <Header work={!!projects.length} />
      <main key={key}>
        <PageMotion />
        <Crumbs path={key} />
        {key === "services" && <ServiceChoices page={page} />}
        {material && (
          <>
            <div className="detailGrid">
              <section className={"detailArt materialArt " + material.toLowerCase()}>
                <h1>{page.headline}</h1>
                <p>{page.intro}</p>
              </section>
              <QuickPrice key={material} material={material} local={local} />
            </div>
            <div className="serviceSwitch">
              <Link
                href={material === "Asphalt" ? "/services/concrete" : "/services/asphalt"}
                className="textlink"
              >
                Explore {material === "Asphalt" ? "concrete sealing" : "asphalt sealcoating"}
                <ArrowUpRight size={18} />
              </Link>
              <Link href="/photo-guide" className="textlink">
                What should I photograph?
                <ArrowUpRight size={18} />
              </Link>
            </div>
            {!!matches.length && <Portfolio projects={matches.slice(0, 1)} />}
          </>
        )}
        {key === "photo-guide" && <Inspection page={page} />}
        {key === "service-area" && <Locations page={page} />}
        {key === "how-it-works" && (
          <>
            <Heading page={page} />
            <Steps heading="Three steps to scheduling" />
            <section className="startRoutes">
              <h2>What do you have handy?</h2>
              <div>
                <Link href="/estimate?path=size">
                  <ToolPrint tool="measure" /> Measurements <ArrowUpRight />
                </Link>
                <Link href="/estimate?path=photo">
                  <ToolPrint tool="camera" /> A few photos <ArrowUpRight />
                </Link>
                <Link href="/estimate">
                  <ToolPrint tool="map" /> Just my ZIP code <ArrowUpRight />
                </Link>
              </div>
            </section>
          </>
        )}
        {key === "faq" && (
          <section className="faqPage">
            <Heading page={page} />
            <QuestionSearch items={info.faq} />
          </section>
        )}
        {key === "work" && (
          <>
            <Heading page={page} />
            <Portfolio projects={projects} />
          </>
        )}
        <section className="topicNote" data-enter>
          <div>
            <h2>{page.noteTitle}</h2>
            <p>{page.note}</p>
          </div>
          <CTA href={href}>{label}</CTA>
        </section>
      </main>
      <Footer work={!!projects.length} info={info} />
    </div>
  );
}
