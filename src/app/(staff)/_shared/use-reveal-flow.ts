"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { revealReasonSchema } from "@/lib/validation/reveal-reason-schema";
import { AUTO_HIDE_SECONDS, createAutoHide } from "./create-auto-hide";
import { revealAnnouncement } from "./reveal-announcement";
import { shouldApplyReveal } from "./should-apply-reveal";
import { shouldRestoreFocus } from "./should-restore-focus";

export type RevealPhase = "idle" | "asking" | "shown";
export type RevealFetch<T> = (reason: string) => Promise<{ ok: true; value: T } | { ok: false; error: string }>;

// The flow behind every ID number reveal: ask for a reason, fetch the value, keep it for 30 seconds, then drop it. The value is
// cleared from state on Hide now, when the time runs out, when the tab is hidden and when the component goes away.
// Focus: into the reason box when it opens (RevealReasonForm), onto Hide now (id hideId) when the value appears, and back to the
// Reveal button (id triggerId) after Hide now or Cancel, or when focus has fallen to the page. A timeout never steals focus.
// A reply that arrives after Cancel, a newer request or unmount is dropped, and a second submit while one is waiting is ignored.
// countOf says how many ID numbers a value holds, for the screen reader announcement.
export function useRevealFlow<T>(fetchValue: RevealFetch<T>, countOf: (value: T) => number = () => 1) {
  const [phase, setPhase] = useState<RevealPhase>("idle");
  const [value, setValue] = useState<T | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_HIDE_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [pending, startTransition] = useTransition();
  const triggerId = useId();
  const hideId = useId();
  const timer = useRef<ReturnType<typeof createAutoHide> | null>(null);
  const previous = useRef<RevealPhase>("idle");
  const phaseNow = useRef<RevealPhase>("idle");
  const latestRequest = useRef(0);
  const waiting = useRef(false);
  const chosenByPerson = useRef(false);
  const shownCount = useRef(1);

  function move(next: RevealPhase) {
    phaseNow.current = next;
    setPhase(next);
  }

  useEffect(() => {
    const autoHide = createAutoHide({
      seconds: AUTO_HIDE_SECONDS,
      onTick: setSecondsLeft,
      onHide: () => {
        setValue(null);
        move("idle");
        setAnnouncement(revealAnnouncement("hidden", shownCount.current));
      },
      visibility: document,
    });
    timer.current = autoHide;
    return () => {
      autoHide.stop();
      timer.current = null;
      latestRequest.current += 1;
      waiting.current = false;
    };
  }, []);

  useEffect(() => {
    const was = previous.current;
    previous.current = phase;
    if (phase === "shown") document.getElementById(hideId)?.focus();
    if (was !== "idle" && phase === "idle") {
      const active = document.activeElement;
      if (shouldRestoreFocus(chosenByPerson.current, !active || active === document.body)) document.getElementById(triggerId)?.focus();
    }
    chosenByPerson.current = false;
  }, [phase, triggerId, hideId]);

  function ask() {
    setError(null);
    move("asking");
  }

  function cancel() {
    latestRequest.current += 1;
    waiting.current = false;
    chosenByPerson.current = true;
    setError(null);
    move("idle");
  }

  function submit(reason: string) {
    if (waiting.current) return;
    const parsed = revealReasonSchema.safeParse(reason);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Give a reason.");
      return;
    }
    setError(null);
    waiting.current = true;
    const requestId = ++latestRequest.current;
    startTransition(async () => {
      const result = await fetchValue(parsed.data);
      if (!shouldApplyReveal(requestId, latestRequest.current, phaseNow.current)) return;
      waiting.current = false;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      shownCount.current = countOf(result.value);
      setValue(result.value);
      move("shown");
      setAnnouncement(revealAnnouncement("shown", shownCount.current));
      timer.current?.start();
    });
  }

  function hide() {
    chosenByPerson.current = true;
    timer.current?.hide();
  }

  return { phase, value, secondsLeft, error, announcement, pending, triggerId, hideId, ask, cancel, submit, hide };
}
