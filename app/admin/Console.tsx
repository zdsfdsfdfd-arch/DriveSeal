"use client";
import { useReady } from "@/lib/useReady";
import { PageEditor } from "./PageEditor";
import { Messages } from "./Messages";
import { useState, useEffect, FormEvent } from "react";
import { ArrowLeft, ArrowRight, RefreshCw, Mail, Phone, MessageSquare, LogOut } from "lucide-react";
import { api, message } from "@/lib/client";
import { range, ref, stages, type Job, type Detail, type Config } from "@/lib/domain";
import { Plan, PhotoView } from "@/components/Evidence";
import Editors from "./Editors";
const date = (s: string) =>
  new Date(s).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Los_Angeles",
  });
export function Account({ logout = false }: { logout?: boolean }) {
  const [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  const [error, err] = useState(""),
    [busy, wait] = useState(false);
  async function act(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    try {
      await api(logout ? "logout" : "login", Object.fromEntries(new FormData(e.currentTarget)));
      location.reload();
    } catch (e) {
      err(message(e));
      wait(false);
    }
  }
  return (
    <form method="post" onSubmit={act}>
      <fieldset className="stack" disabled={!ready}>
        {logout ? (
          <button className="link" disabled={busy}>
            Sign out <LogOut size={17} />
          </button>
        ) : (
          <>
            <div className="eyebrow">
              <i />
              Private access
            </div>
            <h1>Owner sign-in</h1>
            <label>
              Email address
              <input type="email" name="email" required autoComplete="username" />
            </label>
            <label>
              Password
              <input type="password" name="password" required autoComplete="current-password" />
            </label>
            <button className="btn" disabled={busy}>
              Sign in <ArrowRight />
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </form>
  );
}
const tabs = ["Requests", "Rates & ZIP codes", "Contact & FAQ", "Projects", "Signs", "Messages", "Pages"];
const admin = <T,>(body: unknown) => api<T>("admin", body);
export function Console({ initial }: { initial: number }) {
  const ready = useReady();
  const [tab, setTab] = useState(0),
    [id, open] = useState(initial),
    [config, set] = useState<Config>(),
    [error, err] = useState(""),
    [saved, flash] = useState(""),
    [busy, wait] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    if (tab > 0 && tab < 5) {
      admin<Config>({ op: "config" })
        .then(set)
        .catch((e) => err(message(e)));
    }
  }, [tab, version]);
  function nav(i: number, j = 0) {
    open(j);
    setTab(i);
    flash("");
    err("");
    window.history.replaceState(null, "", j ? "/admin?id=" + j : "/admin");
    window.scrollTo(0, 0);
  }
  async function update(data: unknown) {
    if (busy) return;
    wait(true);
    err("");
    flash("");
    try {
      await admin(data);
      if (tab) set(await admin<Config>({ op: "config" }));
      refresh((i) => i + 1);
      flash("Saved.");
      window.scrollTo(0, 0);
    } catch (e) {
      err(message(e));
      window.scrollTo(0, 0);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <nav className="ownerNav" aria-label="Owner tools">
        {tabs.map((t, i) => (
          <button key={t} disabled={!ready} onClick={() => nav(i)} aria-pressed={i === tab}>
            {t}
          </button>
        ))}
      </nav>
      {error && (
        <p role="alert">
          {error}{" "}
          <a href="/admin" className="link">
            Reload
          </a>
        </p>
      )}
      {saved && (
        <p role="status" className="saved">
          {saved}
        </p>
      )}
      {tab === 0 ? (
        id ? (
          <RequestDetail key={id + "-" + version} id={id} back={() => nav(0)} save={update} busy={busy} />
        ) : (
          <Inbox open={(i) => nav(0, i)} />
        )
      ) : tab === 6 ? (
        <PageEditor />
      ) : tab === 5 ? (
        <Messages />
      ) : config ? (
        <Editors key={tab + "-" + version} config={config} tab={tab} save={update} busy={busy} />
      ) : (
        <p>Loading settings…</p>
      )}
    </>
  );
}
function Inbox({ open }: { open: (id: number) => void }) {
  const [rows, set] = useState<Job[]>(),
    [search, find] = useState(""),
    [status, filter] = useState(""),
    [error, err] = useState(""),
    [version, refresh] = useState(0),
    [offset, page] = useState(0);
  useEffect(() => {
    let stale = false;
    function load() {
      admin<Job[]>({ op: "list", search, status, offset })
        .then((r) => {
          if (!stale) {
            set(r);
            err("");
          }
        })
        .catch((e) => {
          if (!stale) err(message(e));
        });
    }
    const timer = setTimeout(load, 180),
      poll = setInterval(load, 30000);
    return () => {
      stale = true;
      clearTimeout(timer);
      clearInterval(poll);
    };
  }, [status, search, version, offset]);
  return (
    <>
      <div className="spread">
        <h1>Requests</h1>
        <button className="link" onClick={() => refresh((v) => v + 1)}>
          <RefreshCw size={17} /> Refresh
        </button>
      </div>
      <div className="fields">
        <label>
          Search
          <input
            type="search"
            placeholder="Name or ZIP"
            value={search}
            onChange={(e) => {
              find(e.target.value);
              page(0);
            }}
          />
        </label>
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              filter(e.target.value);
              page(0);
            }}
          >
            <option value="">All statuses</option>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p role="alert">
          {error}{" "}
          <a className="link" href="/admin">
            Sign in
          </a>
        </p>
      )}
      {!rows ? (
        <p>Loading requests…</p>
      ) : !rows.length ? (
        <p>No requests found.</p>
      ) : (
        <div>
          {rows.slice(0, 50).map((j) => (
            <button className="inboxRow" key={j.id} onClick={() => open(j.id)}>
              <span>
                {ref(j.id)}
                <b className="status" data-new={j.status === "New"}>
                  {j.status}
                </b>
              </span>
              <span>
                {j.contact.name}
                <small>
                  {j.city} {j.zip}
                </small>
              </span>
              <span>
                {j.material}
                <small>{j.price.area ? j.price.area + " sq ft" : "Area unknown"}</small>
              </span>
              <span>
                {j.price.low === null ? "Manual review" : range(j.price)}
                <small>Email · {j.delivery}</small>
              </span>
              <span>
                {j.source ? "Sign · " + j.source : "Website"}
                <small>{date(j.created_at)} PT</small>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="spread">
        {offset > 0 && (
          <button className="link" onClick={() => page(offset - 50)}>
            Previous
          </button>
        )}
        {rows && rows.length > 50 && (
          <button className="link" onClick={() => page(offset + 50)}>
            Next
          </button>
        )}
      </div>
    </>
  );
}
function RequestDetail({
  id,
  back,
  save,
  busy,
}: {
  id: number;
  back: () => void;
  save: (d: unknown) => void;
  busy: boolean;
}) {
  const [data, set] = useState<Detail>(),
    [error, err] = useState("");
  useEffect(() => {
    admin<Detail>({ op: "detail", id })
      .then(set)
      .catch((e) => err(message(e)));
  }, [id]);
  if (error)
    return (
      <p role="alert">
        {error}{" "}
        <button className="link" onClick={back}>
          Back
        </button>
      </p>
    );
  if (!data) return <p>Loading request…</p>;
  const { job: j, photos, history } = data,
    c = j.contact;
  const phone = c.contact.replace(/[^0-9+]/g, "");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save({
      op: "update",
      id,
      status: f.get("status"),
      confirmed: f.get("price") ? Math.round(Number(f.get("price")) * 100) : null,
      scheduled: f.get("date") || null,
      notes: f.get("notes"),
    });
  }
  return (
    <>
      <button className="link" onClick={back}>
        <ArrowLeft size={17} />
        All requests
      </button>
      <div className="spread">
        <h1>{ref(j.id)}</h1>
        <b>
          {date(j.created_at)} PT · {j.source ? "Sign " + j.source : "Website"}
        </b>
      </div>
      <div className="adminGrid">
        <div className="stack">
          <h3>
            {j.material} · {j.city} {j.zip}
          </h3>
          <div className="price">
            <strong>{j.price.low === null ? "Manual review" : range(j.price)}</strong>
            <p>
              {j.price.covered ? "In service area" : "Check availability"}
              {j.price.area ? " · " + j.price.area + " sq ft" : ""}
            </p>
          </div>
          <Plan measure={j.measure} />
          {photos.map((photo, i) => (
            <PhotoView key={photo.id} photo={photo} index={i} />
          ))}
          {j.measure.mode === "review" && <p>No photos or measurements submitted.</p>}
          <section className="stack">
            <h3>Owner notification</h3>
            <p>
              {j.delivery} · Attempts {j.attempts}
            </p>
            {["Retry pending", "Failed", "Not configured"].includes(j.delivery) && (
              <button disabled={busy} className="link" onClick={() => save({ id, op: "retry" })}>
                Retry email
              </button>
            )}
          </section>
        </div>
        <div className="stack">
          <h3>{c.name}</h3>
          <p>
            {c.channel} · {c.contact}
            <br />
            {c.time && "Preferred time · " + c.time}
          </p>
          {c.channel === "Email" ? (
            <a className="btn short" href={"mailto:" + c.contact}>
              <Mail />
              Email customer
            </a>
          ) : (
            <div className="flex gap-2">
              {c.channel === "Text" && (
                <a className="btn short" href={"sms:" + phone}>
                  <MessageSquare />
                  Text
                </a>
              )}
              <a className="btn short" href={"tel:" + phone}>
                <Phone />
                Call
              </a>
            </div>
          )}
          <form onSubmit={submit} className="stack blockForm">
            <label>
              Status
              <select name="status" defaultValue={j.status}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Confirmed price ($)
              <input
                name="price"
                type="number"
                min="0"
                step=".01"
                defaultValue={j.confirmed !== null ? j.confirmed / 100 : ""}
              />
            </label>
            <label>
              Scheduled date
              <input type="date" name="date" defaultValue={j.scheduled || ""} />
            </label>
            <label>
              Private notes
              <textarea name="notes" maxLength={8000} defaultValue={j.notes} />
            </label>
            <button disabled={busy} className="btn">
              Save request
            </button>
          </form>
          <h3>Status history</h3>
          {history.map((v, i) => (
            <p key={i}>
              {date(v.created_at)} PT · <strong>{v.status}</strong>
            </p>
          ))}
        </div>
      </div>
    </>
  );
}
