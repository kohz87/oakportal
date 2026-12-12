"use client";

import { savedAnswersKey } from "../_lib/saved-answers-key";
import { showProblemField } from "../_lib/show-problem-field";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

const KEEPALIVE_MS = 5 * 60 * 1000;

// The one form of the signing screen. The server redirects back with a notice when a sign attempt fails, which reloads the
// page, so the typed answers, signature and initials are kept in this browser tab (sessionStorage) and put back on load. The
// form refuses to post without a signature or initials when the document needs them, and pings the link now and then so a signer who reads
// for a long time keeps the code session. After a refused attempt the first wrong field is focused and scrolled to.
// noValidate: the browser's own bubbles do not name the field, the server's messages do.
export function SignForm({
  token,
  needsSignature,
  needsInitials = false,
  focusId = null,
  children,
}: {
  token: string;
  needsSignature: boolean;
  needsInitials?: boolean;
  focusId?: string | null;
  children: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(savedAnswersKey(token)) ?? "{}") as Record<string, string>;
      for (const [name, value] of Object.entries(saved)) {
        const el = form.elements.namedItem(name);
        if (el instanceof HTMLInputElement) {
          if (el.type === "checkbox") el.checked = value === "on";
          else if (el.type !== "hidden") el.value = value;
          // Tells the page preview above the form about the restored answer.
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      for (const name of ["signature", "initials"]) {
        if (saved[name]) window.dispatchEvent(new CustomEvent("oak-sign-restore", { detail: { name, url: saved[name] } }));
      }
    } catch {
      // Storage unavailable or damaged: start blank.
    }
    const timer = setInterval(() => {
      void fetch("/s/" + encodeURIComponent(token) + "/keepalive", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
    }, KEEPALIVE_MS);
    return () => clearInterval(timer);
  }, [token]);

  useEffect(() => {
    const target = focusId ? document.getElementById(focusId) : null;
    if (target && formRef.current) return showProblemField(target, formRef.current);
  }, [focusId]);

  function remember() {
    const form = formRef.current;
    if (!form) return;
    const saved: Record<string, string> = {};
    for (const el of Array.from(form.elements)) {
      if (!(el instanceof HTMLInputElement) || !el.name) continue;
      if (el.type === "checkbox") saved[el.name] = el.checked ? "on" : "";
      else if (el.name.startsWith("field-") || el.name === "signature" || el.name === "initials") saved[el.name] = el.value;
    }
    try {
      sessionStorage.setItem(savedAnswersKey(token), JSON.stringify(saved));
    } catch {
      // Storage full or blocked: the answers are simply not kept.
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const signature = event.currentTarget.elements.namedItem("signature");
    if (needsSignature && signature instanceof HTMLInputElement && signature.value === "") {
      event.preventDefault();
      setError("Draw or type your signature before you press Sign.");
      return;
    }
    const initials = event.currentTarget.elements.namedItem("initials");
    if (needsInitials && initials instanceof HTMLInputElement && initials.value === "") {
      event.preventDefault();
      setError("Draw or type your initials before you press Sign.");
      return;
    }
    setError("");
    remember();
  }

  return (
    <form ref={formRef} method="post" action={"/s/" + encodeURIComponent(token) + "/sign"} className="card" onSubmit={onSubmit} onChange={remember} noValidate>
      {children}
      {error ? (
        <p className="form-error full" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
