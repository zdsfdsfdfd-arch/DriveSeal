"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { api, message } from "@/lib/client";
import { topics } from "@/lib/topics";

export function ContactForm({ initial }: { initial: string }) {
  const [ready, setReady] = useState(false),
    [done, setDone] = useState(false),
    [busy, wait] = useState(false),
    [error, setError] = useState("");
  const attempt = useRef({ fingerprint: "", key: "" });
  const result = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    if (done) result.current?.focus();
  }, [done]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !ready) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!String(data.body).trim()) {
      setError("Enter a message before sending.");
      return;
    }
    wait(true);
    setError("");
    try {
      const fingerprint = JSON.stringify(data);
      if (attempt.current.fingerprint !== fingerprint)
        attempt.current = { fingerprint, key: crypto.randomUUID() };
      await api("message", { ...data, key: attempt.current.key });
      attempt.current = { fingerprint: "", key: "" };
      setDone(true);
    } catch (e) {
      setError(message(e));
    } finally {
      wait(false);
    }
  }
  if (done)
    return (
      <section className="stack">
        <h2 ref={result} tabIndex={-1}>
          Message received
        </h2>
        <p>
          Your message is in the DriveSeal owner’s inbox. We’ll use the email address you provided to reply.
        </p>
        <a className="link" href="/">
          Back to home
        </a>
      </section>
    );
  return (
    <form method="post" onSubmit={submit}>
      <fieldset className="stack" disabled={!ready || busy}>
        <label>
          Topic
          <select name="topic" defaultValue={initial}>
            {topics.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Email address
          <input name="email" autoComplete="email" type="email" maxLength={180} required />
        </label>
        <label>
          Message
          <textarea name="body" rows={5} maxLength={2000} required aria-describedby="message-info" />
        </label>
        <input
          type="text"
          name="website"
          className="trap"
          autoComplete="off"
          aria-hidden="true"
          tabIndex={-1}
        />
        <p id="message-info" className="policyHint">
          The owner will see your message and email address. Please leave out passwords, payment details and
          ID documents.{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="btn">
          {busy ? "Sending…" : "Send message"} <ArrowRight aria-hidden />
        </button>
      </fieldset>
    </form>
  );
}
