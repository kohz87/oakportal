"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { countNoun } from "@/lib/labels/count-noun";
import { countSearchResults } from "./count-search-results";
import { isSearchStale } from "./is-search-stale";
import { liveSearchHref } from "./live-search-href";
import { markSearchScope } from "./mark-search-scope";
import { reconcileLiveSearch } from "./reconcile-live-search";
import { scheduleLiveSearch } from "./schedule-live-search";

const DEBOUNCE_MS = 300;

// The state of one search box that lives in the address: the text in the box, whether its results are out of date, a
// sentence for screen readers, and the actions. Typing reaches the address after a short pause; clearing and Enter reach it
// at once. The whole query string is watched: when it changes from outside (a tab, a link, Back) the box follows it, unless
// typing is still waiting, which is kept and applied on top of the new address.
export function useLiveSearch(param: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const current = searchParams.get(param) ?? "";
  const [value, setValue] = useState(current);
  const [announcement, setAnnouncement] = useState("");
  const [pending, startTransition] = useTransition();
  const ownQuery = useRef(query);
  const pendingEdit = useRef(false);
  const typed = useRef(current);
  const cancel = useRef<() => void>(() => {});
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const wasStale = useRef(false);
  const stale = isSearchStale(value, current, pending);

  const apply = useCallback(
    (text: string) => {
      pendingEdit.current = false;
      // Build from the address as it is now, not as it was when the timer was set: a tab clicked in between must not be undone.
      const href = liveSearchHref(pathname, window.location.search, param, text);
      ownQuery.current = href.split("?")[1] ?? "";
      startTransition(() => router.replace(href, { scroll: false }));
    },
    [param, pathname, router],
  );

  useEffect(() => {
    if (query === ownQuery.current) return;
    ownQuery.current = query;
    cancel.current();
    const next = reconcileLiveSearch({ urlText: current, typed: typed.current, pendingEdit: pendingEdit.current });
    if (next.reschedule) cancel.current = scheduleLiveSearch(next.typed, DEBOUNCE_MS, apply);
    else {
      typed.current = next.typed;
      setValue(next.typed);
    }
  }, [query, current, apply]);

  useEffect(() => () => cancel.current(), []);
  useEffect(() => {
    const field = fieldRef.current;
    markSearchScope(field, stale);
    if (stale) setAnnouncement("Searching…");
    else if (wasStale.current) {
      const count = countSearchResults();
      setAnnouncement(count === 0 ? "No results" : countNoun(count, "result"));
    }
    wasStale.current = stale;
    return () => markSearchScope(field, false);
  }, [stale]);

  const change = useCallback(
    (text: string) => {
      typed.current = text;
      pendingEdit.current = text.trim() !== "";
      setValue(text);
      cancel.current();
      cancel.current = scheduleLiveSearch(text, DEBOUNCE_MS, apply);
    },
    [apply],
  );
  const submit = useCallback(() => {
    cancel.current();
    apply(value);
  }, [apply, value]);

  return { value, stale, announcement, change, submit, fieldRef };
}
