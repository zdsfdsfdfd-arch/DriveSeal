import { cookies } from "next/headers";
import { readConsent, consentName, surfaceName } from "@/lib/preferences";
import { Header, Footer } from "@/components/SiteFrame";
import { CitiesDecal, QuickRoutes } from "@/components/Signs";
import { ArrowUpRight, MapPin } from "lucide-react";
import { CTA } from "@/components/Brand";
import { Sticky, Services, PhotoLink, Inspection, Availability, Answers } from "@/components/Interactive";
import { Steps, Bridge } from "@/components/Print";
import Compare from "@/components/Compare";
import { settings, published, printUrl, local } from "@/lib/server";
import { defaults, Project } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function Home() {
  const jar = await cookies();
  const choice = readConsent(jar.get(consentName)?.value);
  const concrete = choice === "v1-preferences" && jar.get(surfaceName)?.value === "concrete";
  const projects: Project[] = await published().catch(() => []);
  const info = await settings().catch(() => defaults);
  const business = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "DriveSeal",
    url: printUrl || undefined,
    telephone: info.phone || undefined,
    email: info.email || undefined,
    areaServed: ["Pasco, WA", "Kennewick, WA", "Richland, WA"],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replaceAll("<", "\\u003c") }}
      />
      <div id="home" className="shop">
        <Header work={!!projects.length} />
        <main>
          <section className="hero">
            <div className="pitch">
              <div className="locationSign">
                <span>Driveway sealing</span>
                <span>
                  <MapPin strokeWidth={2.6} size={16} aria-hidden /> Tri-Cities, WA
                </span>
              </div>
              <h1>
                <span>First impressions</span>
                <br />
                <span>
                  start at{" "}
                  <em>
                    the curb.
                    <svg aria-hidden viewBox="0 0 320 26" preserveAspectRatio="none">
                      <path d="M2 23L6 17L1 16Q106 -4 317 5L302 7L319 10L308 11L319 13Q157 4 1 25L9 21ZM105 15Q151 10 223 12Q146 14 76 20Z" />
                    </svg>
                  </em>
                </span>
              </h1>
              <p>Asphalt sealcoating and concrete sealing for homes in Pasco, Kennewick and Richland.</p>
              <div className="firstAction">
                <CTA />
                <CitiesDecal />
              </div>
              <PhotoLink />
            </div>
            <Compare photo pair={projects.find((p) => p.hero)} />
          </section>
          <QuickRoutes />
          <div className="road" aria-hidden />
          <Services concrete={concrete} />
          <Steps />
          <Inspection />
          {!!projects.length && (
            <section id="work" className="pad work">
              <h2>Our Work</h2>
              {projects.slice(0, 2).map((p) => (
                <article key={p.id}>
                  <Compare pair={p} />
                  <div>
                    <h3>
                      {p.city} · {p.material}
                      {p.area ? " · " + p.area.toLocaleString("en-US") + " sq ft" : ""}
                    </h3>
                    <CTA href={"/estimate?material=" + p.material.toLowerCase()}>
                      Get an estimate for a driveway like this
                    </CTA>
                  </div>
                </article>
              ))}
              <a href="/work" className="textlink materialLink">
                View all projects
              </a>
            </section>
          )}

          <section className="region" id="service-area">
            <div className="pad regionContent">
              <div data-enter>
                <div className="eyebrow">
                  <MapPin size={19} />
                  Service area
                </div>
                <h2>
                  Right here in
                  <br />
                  the Tri-Cities.
                </h2>
              </div>
              <div data-enter>
                <p>
                  We seal driveways in Pasco, Kennewick and Richland. Enter your ZIP code to check your
                  neighborhood.
                </p>
                <Availability local={local} />
              </div>
            </div>
            <Bridge />
          </section>
          <section className="pad faq" id="faq">
            <div className="faqIntro" data-enter>
              <h2>FAQ</h2>
              <a className="textlink" href="/faq">
                Search all questions <ArrowUpRight size={19} aria-hidden />
              </a>
            </div>
            <Answers items={info.faq} />
          </section>
          <section className="ready pad">
            <h2 data-enter>
              Ready for a <br className="mobileBreak" />
              fresh finish?
            </h2>
            <CTA />
          </section>
        </main>
        <Footer work={!!projects.length} info={info} />
        <Sticky />
      </div>
    </>
  );
}
