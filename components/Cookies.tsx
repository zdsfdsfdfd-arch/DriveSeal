"use client";
import { useReady } from "@/lib/useReady";
import { Cookie, Settings2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  clearUnapprovedSurface,
  currentChoice,
  saveChoice,
  surfaceDays,
  consentDays,
  type Choice,
} from "@/lib/preferences";

function Options({ onSave }: { onSave: (value: Choice) => void }) {
  const ready = useReady();
  return (
    <div className="cookieOptions">
      <button type="button" disabled={!ready} onClick={() => onSave("v1-essential")}>
        Essential only
      </button>
      <button type="button" disabled={!ready} onClick={() => onSave("v1-preferences")}>
        Allow preferences
      </button>
    </div>
  );
}

const blocked = "Your browser blocked this change. Check your cookie settings and try again.";

export function CookieNotice({ keepForm }: { keepForm: boolean }) {
  const banner = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function sync() {
      clearUnapprovedSurface();
      setHidden(!!currentChoice());
    }
    sync();
    const events = ["focus", "pageshow", "ds:consent"];
    for (const e of events) window.addEventListener(e, sync);
    return () => {
      for (const e of events) window.removeEventListener(e, sync);
    };
  }, []);
  useLayoutEffect(() => {
    const element = banner.current;
    if (!element || hidden) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--cookie-height", element.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--cookie-height");
    };
  }, [hidden]);
  if (hidden) return null;
  return (
    <aside ref={banner} className="cookieNote" aria-label="Cookie choices">
      <Cookie aria-hidden size={29} />
      <p>
        We use cookies for uploads. Can we save your surface choice too?{" "}
        <a
          href="/cookies"
          target={keepForm ? "_blank" : undefined}
          rel={keepForm ? "noopener noreferrer" : undefined}
        >
          Cookie Policy{keepForm && <span className="sr-only"> (opens in a new tab)</span>}
        </a>
      </p>
      {failed ? (
        <div className="cookieError" role="alert">
          {blocked}{" "}
          <button type="button" onClick={() => setHidden(true)}>
            Dismiss
          </button>
        </div>
      ) : (
        <Options onSave={(value) => setFailed(!saveChoice(value))} />
      )}
    </aside>
  );
}

export function CookieSettings() {
  const ready = useReady();
  const dialog = useRef<HTMLDialogElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("");
  function open() {
    setAllowed(currentChoice() === "v1-preferences");
    setError(false);
    setMessage("");
    dialog.current?.showModal();
  }
  function choose(value: Choice) {
    if (!saveChoice(value)) return setError(true);
    dialog.current?.close();
    setMessage(value === "v1-preferences" ? "Preferences allowed" : "Essential cookies only");
  }
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(t);
  }, [message]);
  return (
    <>
      <button type="button" className="openCookies" disabled={!ready} aria-haspopup="dialog" onClick={open}>
        <Settings2 size={17} aria-hidden />
        Cookie settings
      </button>
      <span role="status" className={message ? "cookieSaved" : "sr-only"}>
        {message}
      </span>
      <dialog aria-label="Cookie settings" className="cookieDialog" ref={dialog}>
        <div className="dialogHead">
          <Cookie size={29} aria-hidden />
          <h2>Cookie settings</h2>
          <button type="button" aria-label="Close cookie settings" onClick={() => dialog.current?.close()}>
            <X size={24} />
          </button>
        </div>
        <div className="dialogText">
          <h3>
            Essential cookies <span>Always on</span>
          </h3>
          <p>
            These keep photo uploads private, support owner sign-in and save your cookie choice for{" "}
            {consentDays} days.
          </p>
          <h3>
            Surface preference <span>{allowed ? "On" : "Off"}</span>
          </h3>
          <p>
            Allow us to remember asphalt or concrete for {surfaceDays} days when you select it on the home
            page. Choosing essential only clears the saved surface.
          </p>
          <p>
            <a href="/cookies" target="_blank" rel="noopener noreferrer">
              Read the Cookie Policy<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
          {error && <p role="alert">{blocked}</p>}
          <Options onSave={choose} />
        </div>
      </dialog>
    </>
  );
}
