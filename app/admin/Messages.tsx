"use client";
import { useEffect, useState } from "react";
import { Mail, RefreshCw } from "lucide-react";
import { api, message } from "@/lib/client";
import type { IncomingMessage } from "@/lib/topics";
export function Messages() {
  const [rows, setRows] = useState<IncomingMessage[]>(),
    [version, reload] = useState(0),
    [resolved, setResolved] = useState(false),
    [offset, setOffset] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setError("");
    setRows(undefined);
    api<IncomingMessage[]>("admin", { op: "messages", resolved, offset })
      .then((data) => {
        if (!active) return;
        if (!data.length && offset > 0) setOffset(offset - 20);
        else setRows(data);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [version, resolved, offset]);
  async function update(id: number, remove = false) {
    if (remove && !window.confirm("Permanently delete this message and its email address from the inbox?"))
      return;
    setBusy(true);
    setError("");
    try {
      await api(
        "admin",
        remove ? { op: "deleteMessage", id } : { op: "resolveMessage", id, resolved: !resolved },
      );
      reload((v) => v + 1);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="spread">
        <h1>Messages</h1>
        <button className="link" onClick={() => reload((v) => v + 1)}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>
      <div className="pills">
        {["Open", "Resolved"].map((label, i) => (
          <button
            key={label}
            disabled={busy}
            aria-pressed={resolved === !!i}
            onClick={() => {
              setResolved(!!i);
              setOffset(0);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {!error && !rows && <p>Loading messages…</p>}
      {rows?.length === 0 && <p>No {resolved ? "resolved" : "open"} messages.</p>}
      {rows?.slice(0, 20).map((row) => (
        <article key={row.id} className="messageRow stack">
          <div>
            <h3>{row.topic}</h3>
            <p className="muted">
              {new Date(row.created_at).toLocaleString("en-US", {
                timeZone: "America/Los_Angeles",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              PT
            </p>
          </div>
          <p>{row.body}</p>
          <div>
            <a className="link" href={"mailto:" + encodeURIComponent(row.email).replace("%40", "@")}>
              <Mail size={17} aria-hidden />
              {row.email}
            </a>
            <button type="button" className="link" disabled={busy} onClick={() => update(row.id)}>
              {resolved ? "Reopen" : "Mark resolved"}
            </button>
            <button type="button" className="link" disabled={busy} onClick={() => update(row.id, true)}>
              Delete message
            </button>
          </div>
        </article>
      ))}
      <div className="spread">
        {!!offset && (
          <button className="link" onClick={() => setOffset(offset - 20)}>
            Previous
          </button>
        )}
        {rows && rows.length > 20 && (
          <button className="link" onClick={() => setOffset(offset + 20)}>
            Next
          </button>
        )}
      </div>
    </>
  );
}
