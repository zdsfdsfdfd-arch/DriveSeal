"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { pageNames, type PageState, type PageCopy, type PagePath } from "@/lib/content";
import { api, message } from "@/lib/client";

export function PageEditor() {
  const [pages, setPages] = useState<PageState[]>([]);
  const [path, setPath] = useState<PagePath>("services");
  const [copy, setCopy] = useState<PageCopy>();
  const [busy, wait] = useState(false),
    [status, setStatus] = useState(""),
    [error, setError] = useState("");
  const current = pages.find((p) => p.path === path);
  function choose(row: PageState) {
    setCopy(row.draft ?? row.live);
    setPath(row.path);
    setStatus("");
    setError("");
  }
  async function load() {
    wait(true);
    setError("");
    try {
      const result = await api<PageState[]>("admin", { op: "pages" });
      setPages(result);
      choose(result.find((row) => row.path === path) ?? result[0]);
    } catch (e) {
      setError(message(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function save(mode: "draft" | "publish" | "discard") {
    if (busy || !current || !copy) return;
    if (mode === "discard" && !window.confirm("Discard this draft and return to the published text?")) return;
    setError("");
    setStatus("");
    wait(true);
    try {
      const result = await api<PageState[]>("admin", {
        op: "editPage",
        mode,
        path,
        revision: current.revision,
        copy: mode === "discard" ? current.live : copy,
      });
      setPages(result);
      choose(result.find((row) => row.path === path)!);
      setStatus(
        mode === "draft"
          ? "Draft saved. Visitors still see the published text."
          : mode === "publish"
            ? "Page published."
            : "Draft discarded.",
      );
    } catch (e) {
      setError(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="spread">
        <h1>Pages</h1>
        <button type="button" className="link" onClick={load} disabled={busy}>
          <RefreshCw size={16} />
          Reload editor
        </button>
      </div>
      {current && copy ? (
        <>
          <label>
            Choose a page
            <select
              disabled={busy}
              value={path}
              onChange={(e) => choose(pages.find((p) => p.path === e.target.value)!)}
            >
              {pages.map((row) => (
                <option value={row.path} key={row.path}>
                  {pageNames[row.path]}
                  {row.draft ? " · draft" : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="adminGrid">
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                void save("draft");
              }}
            >
              <fieldset disabled={busy} className="stack">
                <label>
                  Headline
                  <input
                    required
                    maxLength={80}
                    value={copy.headline}
                    onChange={(e) => setCopy({ ...copy, headline: e.target.value })}
                  />
                </label>
                <label>
                  Introduction
                  <textarea
                    required
                    maxLength={360}
                    rows={4}
                    value={copy.intro}
                    onChange={(e) => setCopy({ ...copy, intro: e.target.value })}
                  />
                </label>
                <label>
                  Bottom heading
                  <input
                    required
                    maxLength={95}
                    value={copy.noteTitle}
                    onChange={(e) => setCopy({ ...copy, noteTitle: e.target.value })}
                  />
                </label>
                <label>
                  Bottom text
                  <textarea
                    required
                    maxLength={900}
                    rows={5}
                    value={copy.note}
                    onChange={(e) => setCopy({ ...copy, note: e.target.value })}
                  />
                </label>
                <div className="publishing">
                  <button className="btn" type="submit">
                    Save draft
                  </button>
                  <button className="btn" type="button" onClick={() => save("publish")}>
                    Publish page
                  </button>
                  {current.draft && (
                    <button className="link" type="button" onClick={() => save("discard")}>
                      Discard draft
                    </button>
                  )}
                </div>
              </fieldset>
              {status && (
                <p className="saved" role="status">
                  {status}
                </p>
              )}
            </form>
            <section className="copyPreview stack">
              <div className="eyebrow">Text preview</div>
              <h2>{copy.headline}</h2>
              <p>{copy.intro}</p>
              <hr />
              <h3>{copy.noteTitle}</h3>
              <p>{copy.note}</p>
              <p className="muted">
                {current.publishedAt
                  ? "Last published " + new Date(current.publishedAt).toLocaleString("en-US")
                  : "Using the original published copy."}
              </p>
              {path === "work" ? (
                <p>Our Work appears when an approved project is public.</p>
              ) : (
                <a className="link" href={"/" + path} target="_blank" rel="noopener noreferrer">
                  View public page <ArrowUpRight size={16} />
                </a>
              )}
            </section>
          </div>
        </>
      ) : (
        busy && <p>Loading pages…</p>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
