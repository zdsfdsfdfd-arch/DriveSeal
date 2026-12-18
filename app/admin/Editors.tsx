"use client";
import { useState, FormEvent } from "react";
import { Plus, Trash2, Download } from "lucide-react";
import { media, Config, Project, Rate } from "@/lib/domain";
import { accepts, message, sendFile } from "@/lib/client";
type Save = (d: unknown) => Promise<void>;
type Props = { config: Config; tab: number; save: Save; busy: boolean };
const form = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return new FormData(e.currentTarget);
};
function Rates({ rate, m, save, busy }: { rate?: Rate; m: string; save: Save; busy: boolean }) {
  return (
    <form
      className="stack blockForm"
      onSubmit={(e) => {
        const f = form(e);
        const cents = (k: string) => Math.round(Number(f.get(k)) * 100);
        save({
          op: "rates",
          material: m,
          low: cents("low"),
          high: cents("high"),
          minimum: cents("minimum"),
          active: f.has("active"),
        });
      }}
    >
      <h3>{m}</h3>
      <div className="fields">
        {(["low", "high"] as const).map((k, i) => (
          <label key={k}>
            {i ? "High" : "Low"} ($/sq ft)
            <input
              name={k}
              type="number"
              step=".01"
              min=".01"
              max="1000"
              required
              defaultValue={rate ? rate[k] / 100 : ""}
            />
          </label>
        ))}
      </div>
      <label>
        Minimum charge ($)
        <input
          name="minimum"
          type="number"
          step=".01"
          min="0"
          required
          defaultValue={rate ? rate.minimum / 100 : ""}
        />
      </label>
      <label>
        <input type="checkbox" name="active" defaultChecked={rate?.active} />
        Show estimates for {m.toLowerCase()}
      </label>
      <button className="btn" disabled={busy}>
        Save {m.toLowerCase()} rates
      </button>
    </form>
  );
}
function ProjectForm({ p, save, busy }: { p?: Project; save: Save; busy: boolean }) {
  const [loading, wait] = useState(false),
    [error, err] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    const f = form(e);
    wait(true);
    err("");
    try {
      const before = p?.before_id ?? (await sendFile(f.get("before") as File, true)).id;
      const after = p?.after_id ?? (await sendFile(f.get("after") as File, true)).id;
      await save({
        op: "project",
        id: p?.id || null,
        city: f.get("city"),
        area: f.get("area") ? Number(f.get("area")) : null,
        material: f.get("material"),
        before,
        after,
        permission: f.has("permission"),
        published: f.has("published"),
        hero: f.has("hero"),
      });
    } catch (e) {
      err(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <form className="stack blockForm" onSubmit={submit}>
      <h3>{p ? p.city + " · " + (p.published ? "Published" : "Draft") : "Add a photo pair"}</h3>
      <div className="fields">
        <label>
          City
          <input name="city" defaultValue={p?.city} required maxLength={70} />
        </label>
        <label>
          Surface
          <select name="material" defaultValue={p?.material}>
            <option>Asphalt</option>
            <option>Concrete</option>
          </select>
        </label>
      </div>
      <label>
        Area in sq ft (optional)
        <input type="number" name="area" min={1} defaultValue={p?.area || ""} />
      </label>
      {p ? (
        <div className="fields">
          <img src={media(p.before_id)} alt="Before" />
          <img src={media(p.after_id)} alt="After" />
        </div>
      ) : (
        <>
          <p className="muted">
            Use matching angles. Remove addresses, license plates and other identifying details.
          </p>
          <label>
            Before
            <input type="file" name="before" required accept={accepts} />
          </label>
          <label>
            After
            <input type="file" name="after" required accept={accepts} />
          </label>
        </>
      )}
      <label>
        <input type="checkbox" name="permission" />I have explicit permission to publish both photos.
      </label>
      <label>
        <input type="checkbox" name="published" defaultChecked={p?.published} />
        Publish in Our Work
      </label>
      <label>
        <input type="checkbox" name="hero" defaultChecked={p?.hero} />
        Use this published pair on the home page
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={busy || loading}>
        {loading ? "Preparing…" : "Save project"}
      </button>
    </form>
  );
}
export default function Editors({ config: c, tab, save, busy }: Props) {
  const [faq, change] = useState(c.settings.faq),
    [zones, setZones] = useState(c.zones);
  if (tab === 1)
    return (
      <>
        <h1>Rates &amp; ZIP codes</h1>
        <p>Each save creates a new rate version. Previous requests keep their original range.</p>
        <div className="adminGrid">
          {["Asphalt", "Concrete"].map((m) => (
            <Rates key={m} rate={c.rates.find((r) => r.material === m)} m={m} save={save} busy={busy} />
          ))}
        </div>
        <form
          className="stack blockForm"
          onSubmit={(e) => {
            e.preventDefault();
            save({ op: "zones", zones });
          }}
        >
          <h3>Service area</h3>
          <p>Requests outside these ZIP codes go to manual review.</p>
          {zones.map((z, i) => (
            <div className="flex gap-3 items-end" key={i}>
              <label>
                ZIP code
                <input
                  value={z.zip}
                  maxLength={5}
                  pattern="[0-9]{5}"
                  inputMode="numeric"
                  required
                  onChange={(e) =>
                    setZones(zones.map((a, j) => (i === j ? { ...z, zip: e.target.value } : a)))
                  }
                />
              </label>
              <label>
                City
                <input
                  value={z.city}
                  required
                  maxLength={70}
                  onChange={(e) =>
                    setZones(zones.map((a, j) => (i === j ? { ...z, city: e.target.value } : a)))
                  }
                />
              </label>
              <button
                type="button"
                className="p-3"
                aria-label={"Remove ZIP " + z.zip}
                onClick={() => setZones(zones.filter((_, j) => j !== i))}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          <button type="button" className="link" onClick={() => setZones([...zones, { city: "", zip: "" }])}>
            <Plus size={17} />
            Add ZIP code
          </button>
          <button className="btn" disabled={busy}>
            Save service area
          </button>
        </form>
      </>
    );
  if (tab === 2)
    return (
      <form
        className="stack"
        onSubmit={(e) => {
          const f = form(e);
          save({ op: "settings", settings: { faq, email: f.get("email"), phone: f.get("phone") } });
        }}
      >
        <h1>Contact &amp; FAQ</h1>
        <div className="fields">
          <label>
            Public phone
            <input type="tel" name="phone" defaultValue={c.settings.phone} />
          </label>
          <label>
            Public email
            <input type="email" name="email" defaultValue={c.settings.email} />
          </label>
        </div>
        {faq.map((v, i) => (
          <section className="stack" key={i}>
            <label>
              Question
              <input
                required
                maxLength={180}
                value={v.q}
                onChange={(e) => change(faq.map((a, j) => (i === j ? { ...a, q: e.target.value } : a)))}
              />
            </label>
            <label>
              Answer
              <textarea
                required
                maxLength={1200}
                value={v.a}
                onChange={(e) => change(faq.map((a, j) => (i === j ? { ...a, a: e.target.value } : a)))}
              />
            </label>
            {faq.length > 1 && (
              <button type="button" className="link" onClick={() => change(faq.filter((_, j) => i !== j))}>
                Remove question
              </button>
            )}
          </section>
        ))}
        <button type="button" className="link" onClick={() => change([...faq, { q: "", a: "" }])}>
          <Plus size={17} />
          Add question
        </button>
        <button className="btn" disabled={busy}>
          Save website details
        </button>
      </form>
    );
  if (tab === 3)
    return (
      <>
        <h1>Projects</h1>
        <p>
          Request photos stay private. Upload approved images separately here. To replace the images, add a
          new pair and unpublish the old one.
        </p>
        <div className="adminGrid">
          <ProjectForm save={save} busy={busy} />
          <div>
            {c.projects.map((p) => (
              <ProjectForm p={p} key={p.id} save={save} busy={busy} />
            ))}
          </div>
        </div>
      </>
    );
  return (
    <>
      <h1>Signs</h1>
      {!c.printUrl && (
        <p className="notice">
          Print downloads require a public HTTPS site URL. Preview your sign links below.
        </p>
      )}
      <form
        className="stack"
        onSubmit={(e) => {
          const f = form(e);
          save({ op: "batch", label: f.get("label"), project: f.get("project") || null });
        }}
      >
        <label>
          Batch name
          <input required name="label" maxLength={80} />
        </label>
        <label>
          Featured project
          <select name="project">
            <option value="">Use the illustration</option>
            {c.projects
              .filter((p) => p.published)
              .map((p) => (
                <option value={p.id} key={p.id}>
                  {p.city} · {p.material} · {p.id.slice(0, 6)}
                </option>
              ))}
          </select>
        </label>
        <button className="btn" disabled={busy}>
          Create batch
        </button>
      </form>
      {c.batches.map((b) => (
        <section className="stack" key={b.code}>
          <h3>{b.label}</h3>
          <b>
            {b.opens} opens · {b.leads} requests
          </b>
          <div className="spread">
            <a href={"/s/" + b.code} className="link" target="_blank" rel="noreferrer">
              {c.printUrl}/s/{b.code}
            </a>
            {c.printUrl && (
              <a href={"/api/qr?code=" + b.code} download className="btn">
                <Download />
                Download QR as SVG
              </a>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
