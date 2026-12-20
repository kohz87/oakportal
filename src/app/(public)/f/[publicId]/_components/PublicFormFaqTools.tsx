"use client";

import { useEffect, useState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { keepEnterFromSubmitting } from "./keep-enter-from-submitting";
import { filterFaqItems } from "@/server/forms/public/filter-faq-items";

export interface PublicFormFaqToolsProps {
  /** Whether the block offers a search box. */
  search: boolean;
  /** The id of the FAQ block's element; its questions are the details elements with data-faq-text. */
  targetId: string;
}

// The tools above a FAQ block: a search box (when on), expand all and collapse all. Nothing is drawn on the server or until
// the page has mounted, so a page without script has no dead controls; the questions still open and close by themselves.
export function PublicFormFaqTools({ search, targetId }: PublicFormFaqToolsProps) {
  const [mounted, setMounted] = useState(false);
  const [term, setTerm] = useState("");
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    const timer = window.setTimeout(() => {
      const root = document.getElementById(targetId);
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLDetailsElement>("details[data-faq-text]"));
      const result = filterFaqItems(
        items.map((item, index) => ({ id: String(index), text: item.dataset.faqText ?? "" })),
        term,
      );
      const visible = new Set(result.visible);
      items.forEach((item, index) => {
        const id = String(index);
        if (term.trim() === "") {
          item.hidden = false;
          item.open = item.dataset.openDefault === "true";
        } else {
          item.hidden = !visible.has(id);
          item.open = visible.has(id);
        }
      });
      setShown(result.visible.length);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [mounted, term, targetId]);

  if (!mounted) return null;

  function setAll(open: boolean) {
    const root = document.getElementById(targetId);
    if (!root) return;
    root.querySelectorAll<HTMLDetailsElement>("details").forEach((item) => {
      item.open = open;
    });
  }

  return (
    <div className="pub-faq-tools">
      {search ? (
        <Field label="Search these questions">
          <TextInput type="search" value={term} onChange={(event) => setTerm(event.target.value)} onKeyDown={keepEnterFromSubmitting} />
        </Field>
      ) : null}
      <Button type="button" variant="ghost" size="sm" onClick={() => setAll(true)}>
        Expand all
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setAll(false)}>
        Collapse all
      </Button>
      <span role="status">{term.trim() !== "" && shown === 0 ? "No matching questions." : ""}</span>
    </div>
  );
}
