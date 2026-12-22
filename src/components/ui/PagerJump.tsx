"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Button } from "./Button";
import { buttonClasses } from "./buttonClasses";
import { pagerHref } from "./pager-href";
import { readJumpPage } from "./read-jump-page";
import { showListStart } from "./show-list-start";
import { TextInput } from "./TextInput";

export interface PagerJumpProps {
  /** The page on screen, from 1. */
  current: number;
  pageCount: number;
  /** Link mode: the list's own link with its filters; the jump adds the page to it. */
  baseHref?: string;
  /** Link mode: the address parameter that holds the page. Default "page". */
  pageParam?: string;
  /** Link mode: false keeps the scroll position, as the list's other page links do. */
  scroll?: boolean;
  /** Button mode, for a list paged on the page itself: Go calls this instead of following a link. */
  onPage?: (page: number) => void;
}

// The jump just asked for. Kept outside the component, as the new page may draw the pager afresh.
let jumpedTo: string | null = null;

// "Go to page": a box and a Go button for a long list. Enter and Go behave the same. A number that is not a page shows the range
// under the box, announced to screen readers. After a jump the list's start is brought into view. There is no form here, so Enter never submits a form around the pager.
export function PagerJump({ current, pageCount, baseHref = "", pageParam = "page", scroll, onPage }: PagerJumpProps) {
  const id = useId();
  const inputId = id + "-input";
  const errorId = id + "-error";
  // What was typed, the range message, and the list view they belong to: once the page, the number of pages, or the filters or
  // order (in baseHref) change, both are dropped.
  const at = JSON.stringify([current, pageCount, baseHref]);
  const [typed, setTyped] = useState({ at, text: "", error: "" });
  if (typed.at !== at) setTyped({ at, text: "", error: "" });
  const { text, error } = typed;
  const goRef = useRef<HTMLAnchorElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const viewOf = (page: number) => JSON.stringify([baseHref, pageParam, page]);
  useEffect(() => {
    if (jumpedTo !== viewOf(current)) return;
    jumpedTo = null;
    showListStart(root.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);
  // Checks the box: gives the page when it is a page that exists; otherwise shows the range and gives null.
  const check = (): number | null => {
    const page = readJumpPage(text, pageCount);
    setTyped({ at, text, error: page === null ? "Enter a page from 1 to " + pageCount.toLocaleString("en-SG") : "" });
    return page;
  };
  // Without a page to go to, the link points nowhere ("#"), so the unsaved-changes warning does not ask about leaving.
  const wanted = readJumpPage(text, pageCount);
  const href = wanted === null ? "#" : pagerHref(baseHref, wanted, pageParam);
  const go = () => {
    const page = check();
    if (page === null) return;
    setTyped({ at, text: "", error: "" });
    if (page !== current) jumpedTo = viewOf(page);
    onPage?.(page);
  };
  // Link mode: a bad number stays here; a good one clicks the real link, so the unsaved-changes warning still runs first.
  const followLink = (event: MouseEvent<HTMLAnchorElement>) => {
    const page = check();
    if (page === null) return event.preventDefault();
    // A jump to the page already on screen changes nothing that would empty the box, so it is emptied here. A click that opens a
    // new tab keeps it.
    const plain = event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
    if (page === current && plain) setTyped({ at, text: "", error: "" });
    else if (plain) jumpedTo = viewOf(page);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (onPage) go();
    else if (check() !== null) goRef.current?.click();
  };
  return (
    <div className="tools-l" ref={root}>
      <label htmlFor={inputId} className="sub">
        Go to page
      </label>
      <TextInput
        id={inputId}
        inputMode="numeric"
        autoComplete="off"
        value={text}
        onChange={(event) => setTyped({ at, text: event.target.value, error: "" })}
        onKeyDown={onKeyDown}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        data-no-discard=""
        className="pager-jump-input"
      />
      {onPage ? (
        <Button size="sm" onClick={go}>
          Go
        </Button>
      ) : (
        <Link ref={goRef} href={href} prefetch={false} scroll={scroll} className={buttonClasses({ size: "sm" })} onClick={followLink}>
          Go
        </Link>
      )}
      <span id={errorId} className="form-error full" role="alert">
        {error}
      </span>
    </div>
  );
}
