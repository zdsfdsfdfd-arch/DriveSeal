import { Header, Footer } from "@/components/SiteFrame";
import { defaults } from "@/lib/domain";
import { settings, published, local } from "@/lib/server";
import { topics } from "@/lib/topics";
import { ContactForm } from "./ContactForm";

export const metadata = {
  title: "Contact DriveSeal",
  description:
    "Ask DriveSeal a question about an existing estimate, privacy, accessibility or driveway sealing in the Tri-Cities.",
};
export const dynamic = "force-dynamic";

export default async function Contact({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const [info, projects] = await Promise.all([settings().catch(() => defaults), published().catch(() => [])]);
  const { phone, email } = info;
  const initial = topic === "privacy" ? topics[2] : topic === "accessibility" ? topics[3] : topics[0];
  return (
    <div className="sitePage" id="home">
      <Header work={!!projects.length} />
      <main className="policyPage">
        <div className="policyHead">
          <h1>Contact DriveSeal</h1>
        </div>
        <div className="contactGrid">
          <section className="contactInfo">
            <h2>Get in touch</h2>
            <p>
              Ask about a project or send a question to the owner. For an existing estimate, include your
              request number if you have it.
            </p>
            {email && <a href={"mailto:" + email}>{email}</a>}
            {phone && <a href={"tel:" + phone}>{phone}</a>}
            <p>Looking for a price?</p>
            <a href="/estimate">Get a driveway estimate</a>
          </section>
          <div>
            {local && <div className="notice">Local preview · Test messages stay on this computer</div>}
            <ContactForm initial={initial} />
          </div>
        </div>
      </main>
      <Footer info={info} work={!!projects.length} keepForm />
    </div>
  );
}
