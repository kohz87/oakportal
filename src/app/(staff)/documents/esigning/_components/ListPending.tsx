"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { isListNavigation } from "../_lib/is-list-navigation";

// Shows that the list is loading after a tab, page, sort or view link is clicked. The children stay mounted, so the search box keeps focus.
export function ListPending({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState(false);
  const pathname = usePathname();
  const search = useSearchParams().toString();
  // A new address means the list has arrived.
  useEffect(() => setPending(false), [pathname, search]);
  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor =
      event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!anchor || anchor.hasAttribute("target")) return;
    const href = anchor.getAttribute("href") ?? "";
    // A link elsewhere leaves the note alone.
    if (new URL(href, "http://list.invalid").pathname !== "/documents/esigning")
      return;
    // A link to the address already shown cancels a load still on its way, so no new address would ever clear the note.
    setPending(isListNavigation(href, window.location.search));
  }
  return (
    <div
      className="esg-list-body"
      aria-busy={pending}
      onClickCapture={onClickCapture}
    >
      <p className="foot-note esg-loading" role="status">
        {pending ? "Loading envelopes…" : ""}
      </p>
      {children}
    </div>
  );
}
