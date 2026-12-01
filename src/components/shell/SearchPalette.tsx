"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Dialog, EmptyState, SearchBox } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { filterPaletteItems } from "./palette-items";
import { OPEN_SEARCH_EVENT } from "./shell-keys";
import type { SearchExtraItem } from "./types";
import { usePaletteSearch } from "./use-palette-search";

export interface SearchPaletteProps {
  /** Finds clients, people, documents and forms for the typed text (a server action that checks permissions). */
  search?: (query: string) => Promise<SearchExtraItem[]>;
}

/** Ctrl K / Cmd K jump palette over the nav pages, clients, people, documents and forms. */
export function SearchPalette({ search }: SearchPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const found = usePaletteSearch(query, search);
  const items = useMemo(() => filterPaletteItems(query, found), [query, found]);
  const activeIndex = items.length > 0 ? Math.min(index, items.length - 1) : -1;

  useEffect(() => {
    const show = () => {
      setQuery("");
      setIndex(0);
      setOpen(true);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener(OPEN_SEARCH_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : items.length - 1;
      setIndex((activeIndex + step) % items.length);
    } else if (event.key === "Enter") {
      const item = items[activeIndex];
      if (item) {
        event.preventDefault();
        go(item.href);
      }
    }
  }

  return (
    <Dialog open={open} onClose={() => setOpen(false)} label="Search" hideClose keepWhenTyped>
      <SearchBox
        placeholder="Jump to a page, client, person, document, form or deadline"
        aria-label="Search"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={onKeyDown}
      />
      <div>
        {items.length === 0 ? <EmptyState title="No matches" /> : null}
        {items.map((item, i) => (
          <Link
            key={item.id}
            href={item.href}
            className={cx("pal-item", i === activeIndex && "on")}
            aria-current={i === activeIndex ? "true" : undefined}
            onClick={() => setOpen(false)}
          >
            <span className="pal-text">
              <span title={item.label}>{item.label}</span>
              {item.detail ? <span className="pal-detail" title={item.detail}>{item.detail}</span> : null}
            </span>
            <span title={item.hint}>{item.hint}</span>
          </Link>
        ))}
      </div>
    </Dialog>
  );
}
