import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { Top, Logo } from "./Brand";
import { MenuLinks } from "./Interactive";
import { SiteLinks } from "./SiteLinks";
import { navigation } from "@/lib/content";
import type { Settings } from "@/lib/domain";
import { local } from "@/lib/server";
export function Header({ work }: { work: boolean }) {
  return (
    <Top>
      <MenuLinks work={work} />
    </Top>
  );
}
export function Footer({
  work,
  info,
  keepForm = false,
}: {
  work: boolean;
  info: Settings;
  keepForm?: boolean;
}) {
  return (
    <>
      <footer>
        <div className="footTop">
          <Logo />
          <nav aria-label="Footer">
            {navigation
              .filter((item) => item.path !== "work" || work)
              .map((item) => (
                <Link href={"/" + item.path} key={item.path}>
                  {item.label}
                </Link>
              ))}
          </nav>
          <a href="#home" className="returnTop" aria-label="Back to top">
            <ArrowUp size={24} />
          </a>
        </div>
        <div className="footBottom">
          <span>Pasco · Kennewick · Richland, WA</span>
          {info.phone && <a href={"tel:" + info.phone}>{info.phone}</a>}
          {info.email && <a href={"mailto:" + info.email}>{info.email}</a>}
          {local && <small>Local preview · Test data</small>}
        </div>
      </footer>
      <SiteLinks keepForm={keepForm} />
    </>
  );
}
