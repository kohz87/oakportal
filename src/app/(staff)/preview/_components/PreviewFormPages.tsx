"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { PublicFormView } from "@/app/(public)/f/[publicId]/_components/PublicFormView";
import type { PublicFormPageForm } from "@/app/(public)/f/[publicId]/_lib/form-page-state";
import { splitFormPages } from "../_lib/split-form-pages";

// The public form in the staff preview, one page at a time as a respondent would step through it, with Back and Next
// above it. Nothing is sent or saved.
export function PreviewFormPages({ form }: { form: PublicFormPageForm }) {
  const pages = splitFormPages(form.fields);
  const [index, setIndex] = useState(0);
  const page = pages[Math.min(index, pages.length - 1)];
  const current = Math.min(index, Math.max(pages.length - 1, 0));
  return (
    <>
      {pages.length > 1 ? (
        <nav className="acts pv-pages" aria-label="Form pages">
          <Button size="sm" disabled={current === 0} onClick={() => setIndex(current - 1)}>
            Previous page
          </Button>
          <span role="status">
            Page {current + 1} of {pages.length}
            {page?.title ? " · " + page.title : ""}
          </span>
          <Button size="sm" disabled={current >= pages.length - 1} onClick={() => setIndex(current + 1)}>
            Next page
          </Button>
        </nav>
      ) : null}
      <PublicFormView form={{ ...form, fields: page?.fields ?? form.fields }} preview />
    </>
  );
}
