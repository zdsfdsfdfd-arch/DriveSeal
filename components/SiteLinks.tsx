import { policies } from "@/lib/policies";
import { CookieSettings, CookieNotice } from "./Cookies";

export function SiteLinks({ keepForm = false }: { keepForm?: boolean }) {
  return (
    <>
      <div className="siteLinks">
        <span>© {new Date().getFullYear()} DriveSeal</span>
        <nav aria-label="Site information">
          {[...policies, { href: "/contact", label: "Contact" }].map(({ href, label }) => (
            <a
              key={href}
              href={href}
              target={keepForm ? "_blank" : undefined}
              rel={keepForm ? "noopener noreferrer" : undefined}
            >
              {label}
              {keepForm && <span className="sr-only"> (opens in a new tab)</span>}
            </a>
          ))}
          <CookieSettings />
        </nav>
      </div>
      <CookieNotice keepForm={keepForm} />
    </>
  );
}
