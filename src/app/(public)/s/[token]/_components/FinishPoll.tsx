"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { pollDelay } from "../_lib/poll-delay";

// Keeps the finish screen current while files are made or others sign. It polls the light status route, backs off, and
// stops when the screen is complete, the link is gone, or after a while. It refreshes the page only when the stamp changes.
export function FinishPoll({ token, stamp, phase }: { token: string; stamp: string; phase: "waiting" | "preparing" | "failed" }) {
  const router = useRouter();
  const stampRef = useRef(stamp);
  useEffect(() => {
    stampRef.current = stamp;
  });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let live = true;
    const started = Date.now();
    const later = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      const delay = pollDelay(phase, attempt, Date.now() - started);
      if (delay !== null && live) timer = setTimeout(() => void tick(), delay);
    };
    const tick = async () => {
      timer = null;
      // Hidden pages do not poll; the visibility listener below picks up again when the page is shown.
      if (!live || document.hidden) return;
      attempt += 1;
      try {
        const response = await fetch("/s/" + encodeURIComponent(token) + "/status", { cache: "no-store", credentials: "same-origin" });
        if (response.status === 404) {
          live = false;
          return;
        }
        if (response.ok) {
          const data = (await response.json()) as { stamp: string; done: boolean };
          if (data.stamp !== stampRef.current) {
            stampRef.current = data.stamp;
            router.refresh();
          }
          if (data.done) {
            live = false;
            return;
          }
        }
      } catch {
        // A network error waits for the next, longer, poll.
      }
      later();
    };
    const onVisible = () => {
      if (live && !document.hidden && timer === null) void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    later();
    return () => {
      live = false;
      if (timer !== null) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [token, phase, router]);

  return null;
}
