"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { PublicFormView } from "@/app/(public)/f/[publicId]/_components/PublicFormView";
import type { PublicFormPageForm } from "@/app/(public)/f/[publicId]/_lib/form-page-state";
import { planFormPages } from "@/server/forms/public/pages/plan-form-pages";
import { previewPagingState } from "../_lib/preview-paging-state";

export interface PreviewFormPagesProps {
  form: PublicFormPageForm;
  /** The form has a review step: clients see a review page after the last page. */
  reviewStep?: boolean;
}

// The public form in the staff preview, one page at a time as a respondent would step through it, with Previous and Next
// above it. Nothing is sent or saved. The pages are planned as the public page plans them (a preview runs no rules, so
// every question counts); the page position and heading come from the form's own progress.
export function PreviewFormPages({ form, reviewStep = false }: PreviewFormPagesProps) {
  const pages = planFormPages(form.fields, new Set()).filter((page) => page.visible);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(pages.length - 1, 0));
  const page = pages[current];
  const paged = pages.length > 1 || reviewStep;
  return (
    <>
      {pages.length > 1 ? (
        <nav className="acts pv-pages" aria-label="Form pages">
          <Button size="sm" disabled={current === 0} onClick={() => setIndex(current - 1)}>
            Previous page
          </Button>
          <Button size="sm" disabled={current >= pages.length - 1} onClick={() => setIndex(current + 1)}>
            Next page
          </Button>
        </nav>
      ) : null}
      {reviewStep ? <p className="foot-note">Clients see a review page after the last page.</p> : null}
      <PublicFormView form={{ ...form, fields: page?.fields ?? form.fields, paging: paged && page ? previewPagingState(pages, current, reviewStep, form.submitLabel) : null }} preview />
    </>
  );
}
