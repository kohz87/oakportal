"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { MoreMenu, useToast } from "@/components/ui";
import { SWITCH_LABELS } from "@/lib/templates/switch/switch-labels";
import type { TemplateSwitchKind } from "@/lib/templates/switch/template-switch-types";
import { duplicateTemplateAction } from "../actions/duplicate-template-action";
import { TemplateSwitchDialog } from "./TemplateSwitchDialog";

export interface TemplateMoreMenuProps {
  templateId: string;
  name: string;
  /** The editor's address, for a list row; left out on the template's own page and for a Word template. */
  editHref?: string;
  /** The history's address, for a list row; the template's own page has a History button. */
  historyHref?: string;
  /** Whether the person may create templates, which Duplicate does. */
  canDuplicate: boolean;
  /** What turning it on or off means, for people who may change templates. */
  switchKind?: TemplateSwitchKind;
  /** Entries before the others, for the template's own page. */
  before?: (close: () => void) => ReactNode;
}

// The "…" menu of a template, in its list row and on its page. Duplicate opens the copy through a link of its own, so
// UnsavedChangesGuard asks first when the page has unsaved work (it catches links, not router.push).
export function TemplateMoreMenu({ templateId, name, editHref, historyHref, canDuplicate, switchKind, before }: TemplateMoreMenuProps) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [switching, setSwitching] = useState(false);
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
            {before?.(close)}
            {editHref ? (
              <Link href={editHref} onClick={close}>
                Edit
              </Link>
            ) : null}
            {canDuplicate ? (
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
            ) : null}
            {historyHref ? (
              <Link href={historyHref} onClick={close}>
                History
              </Link>
            ) : null}
            {switchKind ? (
              <button
                type="button"
                onClick={() => {
                  close();
                  setSwitching(true);
                }}
              >
                {SWITCH_LABELS[switchKind]}
              </button>
            ) : null}
          </>
        )}
      </MoreMenu>
      {switching ? <TemplateSwitchDialog templateId={templateId} onClose={() => setSwitching(false)} /> : null}
      {copyId ? <Link ref={copyLink} href={"/setup/templates/" + copyId} prefetch={false} hidden tabIndex={-1} aria-hidden="true" /> : null}
    </>
  );
}
