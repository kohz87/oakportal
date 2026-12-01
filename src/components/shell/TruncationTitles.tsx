"use client";

import { useEffect } from "react";
import { isTextCut } from "./is-text-cut";

// Text that the page cuts short (a long company name in a heading, a list row, a card subtitle, a key-value row, a menu line)
// is given its full text as a hover title the first time the pointer rests on it. Nothing is added to text that fits, or that
// already has a title of its own.
const CUT_TEXT =
  ".clamp-2, .clip, .head .sub, .card-h .s, .li .a > b, .li .a > span, .drop b, .kv dd, .kv dd > a, .pal-text > span, .pal-item > span, .search span, .cosel-pick .input";

const AUTO = "data-auto-title";

export function TruncationTitles() {
  useEffect(() => {
    const over = (event: MouseEvent) => {
      // A table cell carries its full text in data-full; it becomes the hover title only when the cell or something inside it is cut.
      const cell = event.target instanceof Element ? event.target.closest<HTMLElement>("td[data-full]") : null;
      if (cell && !cell.title && cell.dataset.full && (isTextCut(cell) || Array.from(cell.querySelectorAll<HTMLElement>("*")).some(isTextCut))) {
        cell.title = cell.dataset.full;
        cell.setAttribute(AUTO, "");
        return;
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(CUT_TEXT) : null;
      if (!target || target.title || target.closest("[title]") !== null) return;
      const text = (target.textContent ?? "").trim();
      if (text && isTextCut(target)) {
        target.title = text;
        target.setAttribute(AUTO, "");
      }
    };
    // The title lasts only while the pointer is on the text, so it never lingers after the text changes or the window grows.
    const out = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[" + AUTO + "]") : null;
      if (!target || (event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) return;
      target.removeAttribute("title");
      target.removeAttribute(AUTO);
    };
    document.addEventListener("mouseover", over);
    document.addEventListener("mouseout", out);
    return () => {
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseout", out);
    };
  }, []);
  return null;
}
