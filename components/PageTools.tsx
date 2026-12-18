"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import { api, message } from "@/lib/client";
import { type Price, type Settings, range } from "@/lib/domain";
import { useReady } from "@/lib/useReady";
import { Answers } from "./Interactive";
import { CTA } from "./Brand";

export function QuickPrice({ material, local }: { material: "Asphalt" | "Concrete"; local: boolean }) {
  const ready = useReady();
  const [zip, setZip] = useState(""),
    [sq, setSq] = useState(""),
    [busy, setBusy] = useState(false);
  const [price, setPrice] = useState<Price | null>(null),
    [error, setError] = useState("");
  const href = "/estimate?material=" + material.toLowerCase() + (zip.length === 5 ? "&zip=" + zip : "");
  function reset() {
    setPrice(null);
    setError("");
  }
  return (
    <form
      className="quickPrice"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready || busy) return;
        reset();
        setBusy(true);
        try {
          const result = await api<{ price: Price }>("quote", {
            zip,
            material,
            measure: { mode: "area", area: Number(sq) },
          });
          setPrice(result.price);
        } catch (e) {
          setError(message(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Check your price range</h2>
      <p>
        {local
          ? "Local preview · Test ZIP codes and rates"
          : "Use the total area of your driveway in square feet."}
      </p>
      <fieldset disabled={!ready || busy}>
        <label>
          ZIP code
          <input
            required
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="[0-9]{5}"
            maxLength={5}
            placeholder="5 digits"
            value={zip}
            onChange={(e) => {
              reset();
              setZip(e.target.value.replace(/\D/g, ""));
            }}
          />
        </label>
        <label>
          Area (sq ft)
          <input
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={25000000}
            step={1}
            placeholder="Total sq ft"
            value={sq}
            onChange={(e) => {
              reset();
              setSq(e.target.value);
            }}
          />
        </label>
        <button type="submit" className="btn">
          {busy ? "Checking…" : "Check range"}
          <ArrowRight size={21} />
        </button>
      </fieldset>
      <div aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {price && (
          <div className="quickResult">
            <strong>{range(price)}</strong>
            <p>
              {price.low !== null
                ? "Estimated range. We’ll confirm the price after reviewing your driveway."
                : price.covered
                  ? "We’ll check pricing with you."
                  : "We’ll need to check coverage for this ZIP code."}
            </p>
            <CTA href={href + "&path=size&area=" + encodeURIComponent(sq)}>Continue with these details</CTA>
          </div>
        )}
      </div>
      <a className="textlink" href={href + "&path=photo"}>
        Use photos instead <ArrowUpRight size={18} />
      </a>
    </form>
  );
}
export function QuestionSearch({ items }: { items: Settings["faq"] }) {
  const [query, set] = useState("");
  const filtered = items.filter((item) =>
    (item.q + " " + item.a).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="searchFAQ">
      <div className="searchBox">
        <Search size={22} aria-hidden />
        <input
          type="text"
          aria-label="Search questions"
          placeholder="Search questions"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        {query && (
          <button aria-label="Clear search" onClick={() => set("")}>
            <X size={22} />
          </button>
        )}
      </div>
      {filtered.length ? (
        <Answers key={query} items={filtered} />
      ) : (
        <p role="status">
          No matching questions.{" "}
          <a className="textlink" href="/contact">
            Ask DriveSeal
          </a>
        </p>
      )}
    </div>
  );
}
export function CityList({ cities }: { cities: { city: string; zips: string[] }[] }) {
  const [selected, set] = useState(0);
  if (!cities.length) return null;
  return (
    <div className="cityList">
      <div>
        {cities.map((c, i) => (
          <button key={c.city} aria-pressed={selected === i} onClick={() => set(i)}>
            {c.city}
          </button>
        ))}
      </div>
      <div key={selected} className="cityCodes" aria-live="polite">
        <p>Choose a ZIP code in {cities[selected].city} to start your estimate.</p>
        {cities[selected].zips.map((zip) => (
          <a key={zip} href={"/estimate?zip=" + zip} className="textlink">
            {zip}
            <ArrowUpRight size={19} />
          </a>
        ))}
      </div>
    </div>
  );
}
export function PageMotion() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest("main");
    if (!root || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("arrived");
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.08 },
    );
    root.querySelectorAll("[data-enter]").forEach((el) => observer.observe(el));
    const road = root.querySelector<HTMLElement>(".landscape");
    function move() {
      if (!road) return;
      const r = road.getBoundingClientRect();
      road.style.setProperty(
        "--trip",
        String(Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)))),
      );
    }
    if (road) {
      move();
      window.addEventListener("scroll", move, { passive: true });
    }
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", move);
    };
  }, []);
  return <span ref={ref} hidden />;
}
