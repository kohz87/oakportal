"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { arrive } from "@/lib/surface/back-trail/arrive";
import { readTrail } from "@/lib/surface/back-trail/read-trail";
import { takeBackMarker } from "@/lib/surface/back-trail/take-back-marker";
import { writeBackArrival } from "@/lib/surface/back-trail/write-back-arrival";
import { writeBackMarker } from "@/lib/surface/back-trail/write-back-marker";
import { writeTrail } from "@/lib/surface/back-trail/write-trail";

const RESTORE_GIVE_UP_MS = 3000;
// Any of these by the person stops the scroll restore at once (our own scrollTo fires a scroll event, so scroll is not listed).
const USER_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

/**
 * Keeps the trail of addresses this tab has shown, for the Back buttons. The scroll of an address is kept at the moment of
 * any click or press of Enter, before the app moves on (the page has already been scrolled to the top by then). When a
 * Back button returns to an address exactly as it was left, its scroll is put back once the page is tall enough, and the
 * lists on the page are told to take their page number back. Renders nothing.
 */
export function BackTrail({ scope }: { scope: string }): null {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  // Kept in a ref so a repeated run of the effect (React's development check) does not forget it.
  const pending = useRef<{ address: string; scroll: number } | null>(null);
  const landed = useRef<{ address: string; byBack: boolean } | null>(null);

  useEffect(() => {
    const address = pathname + "?" + query;
    const marker = takeBackMarker(scope);
    const arrived = arrive(readTrail(scope), { path: pathname, query }, marker);
    writeTrail(scope, arrived.trail);
    const byBack = arrived.byBack || (landed.current?.address === address && landed.current.byBack);
    landed.current = { address, byBack };
    writeBackArrival(byBack ? scope + ":" + pathname : null);
    // The Back button pressed by key is gone with its page: focus goes to the new page's main area, not to the body.
    if (arrived.byBack && marker?.keyboard) document.getElementById("main")?.focus({ preventScroll: true });
    if (arrived.scroll > 0) pending.current = { address, scroll: arrived.scroll };
    else if (pending.current?.address !== address) pending.current = null;

    // On the window, so it runs before the unsaved-changes warning, which stops a click on a link before the link sees it.
    const keepScroll = (): void => {
      const scrolled = window.scrollY;
      writeTrail(scope, readTrail(scope).map((e) => (e.path === pathname ? { ...e, scroll: scrolled } : e)));
    };
    // The search palette and other keyboard moves leave the page without a click.
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Enter") keepScroll();
    };
    const onClick = (event: MouseEvent): void => {
      keepScroll();
      // Only a plain click on Back moves this tab; with a modifier the address opens elsewhere and this trail stays.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = (event.target as Element).closest?.("a.back-link")?.getAttribute("href");
      if (href) writeBackMarker(scope, { from: pathname, href, ...(event.detail === 0 ? { keyboard: true } : {}) });
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey, true);

    let frame = 0;
    const wanted = pending.current?.scroll ?? 0;
    // Done, or the person moved first: nothing more is put back.
    const give = (): void => {
      pending.current = null;
      cancelAnimationFrame(frame);
      for (const name of USER_EVENTS) window.removeEventListener(name, give);
    };
    if (wanted > 0) {
      for (const name of USER_EVENTS) window.addEventListener(name, give, { passive: true });
      const started = Date.now();
      const tick = (): void => {
        if (document.documentElement.scrollHeight >= wanted + window.innerHeight) {
          window.scrollTo(0, wanted);
          give();
        } else if (Date.now() - started > RESTORE_GIVE_UP_MS) {
          give();
        } else {
          frame = requestAnimationFrame(tick);
        }
      };
      frame = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey, true);
      cancelAnimationFrame(frame);
      for (const name of USER_EVENTS) window.removeEventListener(name, give);
    };
  }, [scope, pathname, query]);

  return null;
}
