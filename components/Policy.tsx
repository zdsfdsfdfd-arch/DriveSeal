import { ArrowUpRight } from "lucide-react";
import { defaults } from "@/lib/domain";
import { settings } from "@/lib/server";
import { policies } from "@/lib/policies";
import { Top } from "./Brand";
import { SiteLinks } from "./SiteLinks";

export async function Policy({
  path,
  intro,
  children,
}: {
  path: (typeof policies)[number]["href"];
  intro: string;
  children: React.ReactNode;
}) {
  const { phone, email } = await settings().catch(() => defaults);
  const title = policies.find(({ href }) => href === path)!.label;
  return (
    <div className="sitePage">
      <Top />
      <main className="policyPage">
        <div className="policyHead">
          <h1>{title}</h1>
          <p>
            Updated <time dateTime="2026-12-18">December 18, 2026</time>
          </p>
        </div>
        <div className="policyGrid">
          <nav aria-label="Policies">
            {policies.map(({ href, label }) => (
              <a key={href} href={href} aria-current={path === href ? "page" : undefined}>
                {label}
                {path === href ? null : <ArrowUpRight size={16} aria-hidden />}
              </a>
            ))}
          </nav>
          <article className="policyBody">
            <p className="policyLead">{intro}</p>
            {children}
            <section id="contact" className="policyContact">
              <h2>Contact DriveSeal</h2>
              <p>
                {path === "/privacy"
                  ? "For a copy, correction or deletion of your information, include your request number if you have one. We may need to confirm who you are before sharing or changing a record."
                  : path === "/accessibility"
                    ? "Tell us which page you were on and what you were trying to do. If you can, include the device or browser you used."
                    : "If you have an estimate in progress, include your request number so we can find it."}
              </p>
              <div>
                <a
                  href={
                    path === "/privacy" || path === "/cookies"
                      ? "/contact?topic=privacy"
                      : path === "/accessibility"
                        ? "/contact?topic=accessibility"
                        : "/contact"
                  }
                >
                  {path === "/privacy" || path === "/cookies"
                    ? "Send a privacy request"
                    : path === "/accessibility"
                      ? "Report an accessibility issue"
                      : "Send a message"}
                </a>
                {email && <a href={"mailto:" + email}>{email}</a>}
                {phone && <a href={"tel:" + phone}>{phone}</a>}
              </div>
            </section>
          </article>
        </div>
      </main>
      <SiteLinks />
    </div>
  );
}
