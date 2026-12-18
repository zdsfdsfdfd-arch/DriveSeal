"use client";
import { useState, useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Check, Camera, Ruler, Pencil, Plus, Trash2 } from "lucide-react";
import {
  measureSchema,
  materials,
  kinds,
  areaOf,
  range,
  ref,
  type Entry,
  type Material,
  type Photo,
  type Price,
  type Measure,
} from "@/lib/domain";
import { api, message } from "@/lib/client";
import { Plan, PhotoView, Uploads } from "@/components/Evidence";
type Result = { city: string | null; price: Price; token: string };
const empty = { length: "", width: "" };
const validZip = (s: string) => /^\d{5}$/.test(s);
function PricePanel({ result }: { result: Result }) {
  return (
    <div aria-live="polite" className="price">
      <strong>{range(result.price)}</strong>
      <p>
        {result.price.low !== null
          ? "Estimated range. We’ll confirm the price after reviewing your driveway."
          : !result.price.covered
            ? "We’ll check availability for your ZIP code and follow up with you."
            : "We’ll review your driveway and follow up with you about pricing."}
      </p>
    </div>
  );
}
export default function Estimate({
  initialZip,
  initialArea,
  spot,
  surface,
  start,
  source,
  local,
}: {
  initialZip?: string;
  initialArea?: string;
  spot?: string;
  surface?: string;
  start?: string;
  source?: string;
  local: boolean;
}) {
  const [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  const direct = start === "photo" || start === "size";
  const [step, go] = useState(0),
    [id, done] = useState(0),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  const [zip, setZip] = useState(initialZip && validZip(initialZip) ? initialZip : ""),
    [mat, pick] = useState<Material | "">(
      surface === "asphalt"
        ? "Asphalt"
        : surface === "concrete"
          ? "Concrete"
          : surface === "unsure"
            ? materials[2]
            : "",
    );
  const [mode, choose] = useState(direct ? start : "");
  const fromService =
    start === "size" &&
    typeof initialArea === "string" &&
    /^\d{1,8}$/.test(initialArea) &&
    Number(initialArea) >= 1 &&
    Number(initialArea) <= 25000000
      ? initialArea
      : "";
  const [sq, setSq] = useState(fromService),
    [total, toggle] = useState(!!fromService),
    [sections, setSections] = useState([empty]);
  const [photos, setPhotos] = useState<Photo[]>([]),
    [quote, setQuote] = useState<Result | null>(null);
  const [name, setName] = useState(""),
    [channel, via] = useState<Entry["contact"]["channel"]>("Text"),
    [phone, setPhone] = useState(""),
    [email, setEmail] = useState(""),
    [time, setTime] = useState(""),
    [website, setWebsite] = useState("");
  const key = useRef(""),
    top = useRef<HTMLHeadingElement>(null);
  const where = direct ? 1 : 0,
    how = 1 - where;
  const measure: Measure =
    mode === "size"
      ? total
        ? { mode: "area", area: Number(sq) }
        : {
            mode: "sections",
            sections: sections.map((s) => ({ width: Number(s.width), length: Number(s.length) })),
          }
      : { mode: mode === "photo" ? "photo" : "review" };
  const valid =
    !!mode &&
    measureSchema.safeParse(measure).success &&
    (mode !== "size" || !!areaOf(measure)) &&
    (mode !== "photo" || !!photos.length);
  const input = JSON.stringify({ zip, material: mat, measure: valid ? measure : { mode: "review" } });
  useEffect(() => {
    if (step === 2) return;
    setQuote(null);
    if (!validZip(zip) || !mat) return;
    let stale = false;
    const timer = setTimeout(() => {
      api<Result>("quote", JSON.parse(input))
        .then((q) => {
          if (!stale) setQuote(q);
        })
        .catch(() => {});
    }, 230);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [input, step, mat, zip]);
  function jump(n: number) {
    err("");
    go(n);
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  async function next(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    err("");
    if (step === where && (!validZip(zip) || !mat))
      return err("Enter your five-digit ZIP code and choose a surface.");
    if (step === how && !valid)
      return err(
        mode === "photo"
          ? "Add a photo or choose a manual review."
          : "Enter valid dimensions or choose a manual review.",
      );
    if (step === 0) return jump(1);
    wait(true);
    try {
      if (step === 1) {
        setQuote(await api<Result>("quote", { zip, material: mat, measure }));
        jump(2);
        return;
      }
      if (!name.trim()) return err("Please enter your name.");
      if (channel !== "Email" && !/^1?\d{10}$/.test(phone.replace(/\D/g, "")))
        return err("Enter a 10-digit U.S. phone number.");
      if (!key.current) key.current = crypto.randomUUID();
      const result = await api<{ id?: number; updated?: Result }>("submit", {
        zip,
        material: mat,
        measure,
        photos: mode === "photo" ? photos : [],
        source: source && /^[\w-]{4,24}$/.test(source) ? source : null,
        token: quote?.token,
        idempotency: key.current,
        website,
        contact: { name, channel, contact: channel === "Email" ? email : phone, time },
      });
      if (result.updated) {
        setQuote(result.updated);
        err("Your estimate has changed. Review the updated details below, then send your request again.");
        window.scrollTo(0, 0);
        return;
      }
      if (result.id) {
        done(result.id);
        window.scrollTo(0, 0);
      }
    } catch (e) {
      err(message(e));
    } finally {
      wait(false);
    }
  }
  const steps = direct ? ["Details", "Driveway", "Review"] : ["Driveway", "Details", "Review"];
  if (id)
    return (
      <div className="stack finish" role="status">
        <Check size={52} />
        <div className="eyebrow">
          <i />
          Request received
        </div>
        <h1>{ref(id)}</h1>
        <p>
          Thanks, {name.trim()}. We’ll review your driveway and{" "}
          {channel === "Phone" ? "call" : channel === "Text" ? "text" : "email"} you to discuss{" "}
          {quote?.price.covered ? "the next steps" : "availability"}. We’ll agree on a price before scheduling
          any work.
        </p>
        {local && <p className="notice">Local test request · No messages will be sent.</p>}
        <a className="btn" href="/">
          Back to home
        </a>
      </div>
    );
  return (
    <>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s} aria-current={step === i ? "step" : undefined} data-on={step >= i}>
            <b>{step > i ? <Check size={18} /> : i + 1}</b>
            {s}
          </li>
        ))}
      </ol>
      {local && <div className="notice">Local preview · Test ZIP codes and rates · No messages sent</div>}
      <form method="post" onSubmit={next}>
        <fieldset className="stack stepAnimate" key={step} disabled={!ready}>
          <h1 ref={top} tabIndex={-1}>
            {step === where
              ? "Tell us about your driveway"
              : step === how
                ? mode === "photo"
                  ? "Show us your driveway"
                  : mode === "size"
                    ? "How big is your driveway?"
                    : "Size or photos?"
                : "Review your request"}
          </h1>
          {step === where && (
            <>
              <label>
                ZIP code
                <input
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="5-digit ZIP code"
                  maxLength={5}
                  pattern="[0-9]{5}"
                  value={zip}
                  onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </label>
              <fieldset>
                <legend>What’s under your tires?</legend>
                <div className="surfacePick">
                  {materials.map((m, i) => (
                    <button type="button" key={m} aria-pressed={mat === m} onClick={() => pick(m)}>
                      {i < 2 && <span className={"sample tex" + i} />}
                      {m}
                      {mat === m && <Check size={19} />}
                    </button>
                  ))}
                </div>
              </fieldset>
              {quote && validZip(zip) && (
                <p className="muted" role="status">
                  {quote.price.covered
                    ? `We serve ${quote.city}, WA.`
                    : "We’ll need to confirm service in your area. Send a request and we’ll check your ZIP code."}
                </p>
              )}
              {direct && valid && quote && <PricePanel result={quote} />}
            </>
          )}
          {step === how && (
            <>
              {!!mat && (
                <div className="spread">
                  <span>
                    {mat} {zip ? " · " + zip : ""}
                  </span>
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      if (!direct) jump(0);
                      else pick("");
                    }}
                  >
                    {direct ? "Clear surface" : "Change"}
                  </button>
                </div>
              )}
              <div className="paths">
                {(["size", "photo"] as const).map((m) => (
                  <button
                    type="button"
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => {
                      choose(m);
                      err("");
                    }}
                  >
                    {m === "size" ? <Ruler /> : <Camera />}
                    {m === "size" ? "I know the size" : "Use photos instead"}
                  </button>
                ))}
              </div>
              {mode === "size" && (
                <>
                  <div className="pills">
                    {["Length × width", "Total sq ft"].map((s, i) => (
                      <button type="button" key={s} aria-pressed={total === !!i} onClick={() => toggle(!!i)}>
                        {s}
                      </button>
                    ))}
                  </div>
                  {total ? (
                    <label>
                      Area (sq ft)
                      <input
                        type="number"
                        inputMode="decimal"
                        min="1"
                        step="0.01"
                        max="25000000"
                        value={sq}
                        onChange={(e) => setSq(e.target.value)}
                        required
                      />
                    </label>
                  ) : (
                    <div className="measureGrid">
                      <div className="stack">
                        {sections.map((s, i) => (
                          <fieldset key={i}>
                            <legend>Section {i ? "B" : "A"}</legend>
                            <div className="fields">
                              {(["length", "width"] as const).map((k) => (
                                <label key={k}>
                                  {k === "length" ? "Length" : "Width"} (ft)
                                  <input
                                    type="number"
                                    required
                                    inputMode="decimal"
                                    min="0.01"
                                    max="5000"
                                    step="0.01"
                                    value={s[k]}
                                    onChange={(e) =>
                                      setSections(
                                        sections.map((r, j) => (i === j ? { ...r, [k]: e.target.value } : r)),
                                      )
                                    }
                                  />
                                </label>
                              ))}
                            </div>
                          </fieldset>
                        ))}
                        <button
                          type="button"
                          className="link"
                          onClick={() =>
                            setSections(sections.length === 1 ? [...sections, empty] : [sections[0]])
                          }
                        >
                          {sections.length === 1 ? (
                            <>
                              <Plus size={17} />
                              Add a section
                            </>
                          ) : (
                            <>
                              <Trash2 size={17} />
                              Remove section B
                            </>
                          )}
                        </button>
                        <p className="muted">
                          For an L shape, measure the full first rectangle. Start the second at its edge so
                          the corner counts only once.
                        </p>
                      </div>
                      <div>
                        {valid ? (
                          <Plan measure={measure} />
                        ) : (
                          <div className="emptyPlan">
                            <svg width="140" height="106" viewBox="0 0 140 106" aria-hidden>
                              <path d="M16 6H75V100H16Z" fill="#313537" />
                              <path d="M75 60H124V100H75Z" fill="#ffcb21" />
                              <text x="40" y="58" fill="white">
                                A
                              </text>
                              <text x="94" y="85">
                                B
                              </text>
                            </svg>
                            <p>Example · L-shaped driveway</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {total && valid && <Plan measure={measure} />}
                </>
              )}
              {mode === "photo" && (
                <Uploads
                  suggestion={kinds.find((k) => k === spot)}
                  photos={photos}
                  onChange={setPhotos}
                  busy={busy}
                  setBusy={wait}
                />
              )}
              <button
                type="button"
                className="manual"
                aria-pressed={mode === "review"}
                onClick={() => {
                  choose("review");
                  err("");
                }}
              >
                Have our team review it <small>Continue without photos or dimensions</small>
              </button>
              {quote && valid && mode === "size" && <PricePanel result={quote} />}
            </>
          )}

          {step === 2 && quote && (
            <>
              {error.startsWith("Your estimate") && <p role="alert">{error}</p>}
              <PricePanel result={quote} />
              <div className="summary stack">
                <div className="spread">
                  <b>
                    {mat} · {quote.city ? quote.city + ", WA " : ""}
                    {zip}
                  </b>
                  <button type="button" className="link" onClick={() => jump(where)}>
                    <Pencil size={15} />
                    Edit driveway
                  </button>
                </div>
                <div className="spread">
                  <b>{mode === "size" ? "Measurements" : mode === "photo" ? "Photos" : "Manual review"}</b>
                  <button type="button" className="link" onClick={() => jump(how)}>
                    <Pencil size={15} />
                    Edit details
                  </button>
                </div>
                <Plan measure={measure} />
                {mode === "photo" && photos.map((p, i) => <PhotoView photo={p} index={i} key={p.id} />)}
              </div>
              <div>
                <h3>How can we reach you?</h3>
              </div>
              <label>
                Name
                <input
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <fieldset>
                <legend>Preferred contact method</legend>
                <div className="pills">
                  {(["Text", "Phone", "Email"] as const).map((c) => (
                    <button type="button" key={c} aria-pressed={channel === c} onClick={() => via(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
              {channel === "Email" ? (
                <label>
                  Email address
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={180}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
              ) : (
                <label>
                  Phone number
                  <input
                    type="tel"
                    autoComplete="tel"
                    maxLength={26}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>
              )}
              <label>
                Best time to reach you (optional)
                <input maxLength={120} value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
              <p className="policyHint">
                Sending a request lets us follow up by{" "}
                {channel === "Email" ? "email" : channel === "Text" ? "text message" : "phone"}. It doesn’t
                book a visit. See our{" "}
                <a href="/privacy" target="_blank" rel="noopener noreferrer">
                  Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
                </a>{" "}
                and{" "}
                <a href="/terms" target="_blank" rel="noopener noreferrer">
                  Terms of Use<span className="sr-only"> (opens in a new tab)</span>
                </a>
                .
              </p>
              <input
                type="text"
                tabIndex={-1}
                aria-hidden="true"
                autoComplete="off"
                className="trap"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </>
          )}
          {error && !error.startsWith("Your estimate") && <p role="alert">{error}</p>}
          <div className="actions spread">
            {step > 0 ? (
              <button className="link" type="button" disabled={busy} onClick={() => jump(step - 1)}>
                <ArrowLeft size={17} />
                Back
              </button>
            ) : (
              <span />
            )}
            <button type="submit" className="btn" disabled={busy}>
              {busy
                ? "Please wait…"
                : step === 2
                  ? "Send My Request"
                  : step === where && quote && !quote.price.covered
                    ? "Check availability"
                    : step === 1
                      ? "Review request"
                      : "Continue"}
              <ArrowRight />
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
