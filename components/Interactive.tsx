"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigation, type PageCopy } from "@/lib/content";
import { useReady } from "@/lib/useReady";
import { Menu, X, Check, Camera, ArrowRight, ArrowUpRight, ArrowLeft, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "@/lib/client";
import type { Settings } from "@/lib/domain";
import { rememberSurface } from "@/lib/preferences";
import FinishPrint from "./FinishPrint";
import { CTA } from "./Brand";
export function MenuLinks({ work }: { work: boolean }) {
  const [open, set] = useState(false);
  const current = usePathname().split("/")[1];
  const ready = useReady();
  useEffect(() => {
    if (!open) return;
    function close(event: KeyboardEvent) {
      if (event.key === "Escape") {
        set(false);
        document.querySelector<HTMLButtonElement>(".mobileMenu")?.focus();
      }
    }
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  return (
    <>
      <nav className={open ? "nav open" : "nav"} id="links" aria-label="Main" onClick={() => set(false)}>
        {navigation
          .filter((item) => item.path !== "work" || work)
          .map((item) => (
            <Link
              href={"/" + item.path}
              key={item.path}
              aria-current={current === item.path ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
      </nav>
      <CTA className="headerCTA" />
      <button
        type="button"
        className="mobileMenu"
        disabled={!ready}
        aria-controls="links"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </>
  );
}

export function Sticky() {
  const [shown, set] = useState(false);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion:reduce)");
    const shop = document.querySelector<HTMLElement>(".shop")!;
    const hero = shop.querySelector<HTMLElement>(".hero")!;
    const end = shop.querySelector<HTMLElement>(".ready")!;
    const bridge = shop.querySelector<HTMLElement>(".landscape")!;
    let pending = 0;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("arrived");
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.04 },
    );
    shop.querySelectorAll("[data-enter]").forEach((el) => observer.observe(el));
    const frame = () => {
      pending = 0;
      const bottom = hero.getBoundingClientRect().bottom;
      set(
        bottom < 0 &&
          (!window.visualViewport || window.visualViewport.height > innerHeight * 0.74) &&
          !document.activeElement?.matches("input,textarea,select") &&
          end.getBoundingClientRect().top > innerHeight - 50,
      );
      if (reduce.matches) return;
      const rect = bridge.getBoundingClientRect();
      if (rect.top < innerHeight + 80 && rect.bottom > -80) {
        const progress = Math.min(1, Math.max(0, (innerHeight - rect.top) / (innerHeight + rect.height)));
        bridge.style.setProperty("--trip", String(progress));
      }
      if (bottom > -20)
        shop.style.setProperty(
          "--distance",
          String(Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight))),
        );
    };
    const queue = () => {
      if (!pending) pending = requestAnimationFrame(frame);
    };
    frame();
    const events = ["scroll", "resize", "focusin", "focusout"];
    for (const event of events) window.addEventListener(event, queue, { passive: true });
    window.visualViewport?.addEventListener("resize", queue);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(pending);
      for (const e of events) window.removeEventListener(e, queue);
      window.visualViewport?.removeEventListener("resize", queue);
    };
  }, []);
  return shown ? <CTA className="stickyCTA" /> : null;
}
export function Services({ concrete }: { concrete: boolean }) {
  const ready = useReady();
  const [index, set] = useState(concrete ? 1 : 0);
  return (
    <section className="pad services" id="services">
      <div className="spread">
        <h2 data-enter>What’s under your tires?</h2>
        <a className="textlink" href="/estimate?path=photo&material=unsure">
          <Camera size={21} />
          I’m not sure
        </a>
      </div>
      <div className="choices" data-enter>
        {["Asphalt", "Concrete"].map((material, i) => (
          <button
            key={material}
            aria-label={material}
            disabled={!ready}
            aria-pressed={index === i}
            onClick={() => {
              set(i);
              rememberSurface(i ? "concrete" : "asphalt");
            }}
            className={"surface tex" + i}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const el = e.currentTarget,
                r = el.getBoundingClientRect();
              el.style.setProperty("--lensX", ((e.clientX - r.left) * 100) / r.width + "%");
              el.style.setProperty("--lensY", ((e.clientY - r.top) * 100) / r.height + "%");
            }}
          >
            <span className="sampleTag">
              {material}
              <small>{i ? "Slabs with straight joints" : "Pebbly, dark surface"}</small>
            </span>
            <span className="choose">{index === i ? <Check /> : <Plus />}</span>
            <i className="lens" aria-hidden />
          </button>
        ))}
      </div>
      <div className="serviceCopy" aria-live="polite" key={index}>
        <FinishPrint concrete={index === 1} />
        <div>
          <h3>{index ? "Concrete sealing" : "Asphalt sealcoating"}</h3>
          <p>
            {index
              ? "Sealer helps keep moisture out while preserving the natural gray of your concrete."
              : "Sealcoating gives faded asphalt a deeper black finish and helps keep water out."}
          </p>
          <Link className="textlink materialLink" href={index ? "/services/concrete" : "/services/asphalt"}>
            Explore {index ? "concrete sealing" : "asphalt sealcoating"} <ArrowUpRight size={18} />
          </Link>
        </div>
        <CTA href={"/estimate?material=" + (index ? "concrete" : "asphalt")}>
          Get My {index ? "Concrete" : "Asphalt"} Estimate
        </CTA>
      </div>
    </section>
  );
}
export function PhotoLink() {
  return (
    <a href="/estimate?path=photo" className="textlink photoLink">
      <Camera size={21} />
      No measurements? Start with a photo.
    </a>
  );
}
const spots = [
  {
    title: "Cracks",
    kind: "Crack",
    x: 26,
    y: 39,
    text: "Get close enough to show both sides of the crack. A second shot from a few steps back helps us see where it runs. A wide gap may need repair before sealing.",
  },
  {
    title: "Stains",
    kind: "Stain",
    x: 54,
    y: 66,
    text: "Take a photo in daylight with a little clean pavement in the frame. If you know what spilled, add a note so we can check how to prep the spot.",
  },
  {
    title: "Broken edges",
    kind: "Edge damage",
    x: 84,
    y: 36,
    text: "Stand beside the driveway and point your camera along the edge. Include the ground next to it so we can see where the surface is starting to break away.",
  },
];
export function Inspection({ page }: { page?: PageCopy } = {}) {
  const [active, select] = useState(0),
    spot = spots[active];
  return (
    <section className="pad walkthrough" id="guide">
      <div className="inspectIntro" data-enter>
        <div className="eyebrow">
          <Camera size={20} />
          Photo guide
        </div>
        {page ? (
          <h1>{page.headline}</h1>
        ) : (
          <h2>
            What should
            <br /> I photograph?
          </h2>
        )}
        <p>
          {page?.intro ??
            "Start with the whole driveway from the street. Tap a number to see what we look for up close."}
        </p>
      </div>
      <div className="inspectArt" data-enter>
        <img
          loading={page ? "eager" : "lazy"}
          width="1300"
          height="860"
          src="/inspection.webp"
          srcSet="/inspection-small.webp 800w, /inspection.webp 1625w"
          sizes="(max-width:760px) 92vw,54vw"
          alt="Sample driveway with a crack, a dark stain and a crumbling edge"
        />
        {spots.map(({ title, x, y }, i) => (
          <button
            key={title}
            aria-label={"Show " + title.toLowerCase()}
            aria-pressed={active === i}
            style={{ left: x + "%", top: y + "%" }}
            onClick={() => select(i)}
          >
            {i + 1}
          </button>
        ))}
        <span className="caption">Illustration</span>
      </div>
      <div className="inspectDetails">
        <div className="spread">
          <div aria-live="polite">
            <h3 key={active}>
              {active + 1}. {spot.title}
            </h3>
          </div>
          <div className="flip">
            <button onClick={() => select((active + 2) % 3)} aria-label="Previous spot">
              <ArrowLeft />
            </button>
            <button onClick={() => select((active + 1) % 3)} aria-label="Next spot">
              <ArrowRight />
            </button>
          </div>
        </div>
        <p key={spot.kind}>{spot.text}</p>
        <a className="textlink" href={"/estimate?path=photo&spot=" + encodeURIComponent(spot.kind)}>
          Send a photo of this issue <ArrowUpRight size={20} />
        </a>
      </div>
    </section>
  );
}
export function Availability({ local }: { local: boolean }) {
  const [zip, set] = useState(""),
    [checking, wait] = useState(false),
    [result, show] = useState<{ city: string | null } | null>(null),
    [err, error] = useState("");
  return (
    <form
      className="zipInquiry"
      onSubmit={async (e) => {
        e.preventDefault();
        if (checking) return;
        wait(true);
        error("");
        show(null);
        try {
          show(await api<{ city: string | null }>("area", { zip }));
        } catch {
          error("We couldn’t check that ZIP code. Send us a request and we’ll check it for you.");
        } finally {
          wait(false);
        }
      }}
    >
      <label htmlFor="zipQuick">ZIP code{local && <small>Local preview · Test ZIP codes</small>}</label>
      <div>
        <input
          type="text"
          aria-label="ZIP code"
          id="zipQuick"
          inputMode="numeric"
          autoComplete="postal-code"
          required
          maxLength={5}
          pattern="[0-9]{5}"
          placeholder="5 digits"
          value={zip}
          readOnly={checking}
          onChange={(e) => {
            show(null);
            error("");
            set(e.target.value.replace(/\D/g, ""));
          }}
        />
        <button type="submit" disabled={checking} className="btn">
          {checking ? "Checking…" : "Check ZIP"}
          <ArrowRight size={20} />
        </button>
      </div>
      <div aria-live="polite" className="zipAnswer">
        {(result || err) && (
          <>
            <span>
              {err ||
                (result?.city
                  ? "We serve " + result.city + ", WA."
                  : "Let’s check your address with the team.")}
            </span>
            <a className="textlink" href={"/estimate?zip=" + zip}>
              {result?.city ? "Get My Estimate" : "Check availability"}
              <ArrowUpRight size={19} />
            </a>
          </>
        )}
      </div>
    </form>
  );
}
export function Answers({ items }: { items: Settings["faq"] }) {
  const [active, set] = useState<number | null>(null);
  return (
    <div className="answers" data-enter>
      {items.map(({ q, a }, i) => (
        <div key={i} className="question">
          <h3>
            <button
              aria-controls={"answer" + i}
              aria-expanded={active === i}
              onClick={() => set(active === i ? null : i)}
            >
              {q}
              <Plus />
            </button>
          </h3>
          <div className="answer" id={"answer" + i} aria-hidden={active !== i}>
            <div>
              <p>{a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
