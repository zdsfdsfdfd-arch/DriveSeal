import { CTA, Top } from "@/components/Brand";
import { SiteLinks } from "@/components/SiteLinks";
export default function NotFound() {
  return (
    <div className="sitePage">
      <Top />
      <main className="flow stack">
        <p className="eyebrow">404 / DriveSeal</p>
        <h1>We couldn’t find this page.</h1>
        <p>
          The link may be outdated. You can still request a driveway estimate or get in touch with the team.
        </p>
        <CTA />
        <a className="link" href="/contact">
          Contact DriveSeal
        </a>
      </main>
      <SiteLinks />
    </div>
  );
}
