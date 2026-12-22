"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { MoreMenu, useToast } from "@/components/ui";
import { duplicateTemplateAction } from "../actions/duplicate-template-action";

export interface TemplateMoreMenuProps {
  templateId: string;
  name: string;
  /** The editor's address, for a list row; left out on the template's own page and for a Word template. */
  editHref?: string;
}

// The "…" menu of a template, in its list row and on its page. Duplicate opens the copy through a link of its own, so
// UnsavedChangesGuard asks first when the page has unsaved work (it catches links, not router.push).
export function TemplateMoreMenu({ templateId, name, editHref }: TemplateMoreMenuProps) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [copyId, setCopyId] = useState<string | null>(null);
  const copyLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (copyId) copyLink.current?.click();
  }, [copyId]);
  const duplicate = () =>
    start(async () => {
      try {
        const result = await duplicateTemplateAction(templateId);
        if (!result.ok || !result.id) {
          toast(result.error ?? "The template could not be duplicated.");
          return;
        }
        toast("Duplicated. The copy is on its own from now on.");
        setCopyId(result.id);
      } catch {
        toast("Could not reach the server. Check your connection and try again.");
      }
    });
  return (
    <>
      <MoreMenu label={"More actions for " + name}>
        {(close) => (
          <>
            {editHref ? (
              <Link href={editHref} onClick={close}>
                Edit
              </Link>
            ) : null}
            <button
              type="button"
              aria-disabled={pending}
              onClick={() => {
                close();
                if (!pending) duplicate();
              }}
            >
              Duplicate
            </button>
          </>
        )}
      </MoreMenu>
      {copyId ? <Link ref={copyLink} href={"/setup/templates/" + copyId} prefetch={false} hidden tabIndex={-1} aria-hidden="true" /> : null}
    </>
  );
}
