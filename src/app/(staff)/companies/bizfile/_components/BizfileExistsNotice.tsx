"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { reviewBizfileForExistingCompanyAction } from "../actions/review-for-existing-company-action";

// Shown when a BizFile's UEN is already a company: nothing new is made, and the person may review the saved reading for that company.
export interface BizfileExistsNoticeProps {
  documentId: string;
  companyId: string;
  companyName: string;
}

export function BizfileExistsNotice({ documentId, companyId, companyName }: BizfileExistsNoticeProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function review() {
    setError(null);
    startTransition(async () => {
      const result = await reviewBizfileForExistingCompanyAction(documentId);
      setError(result?.error ?? null);
    });
  }

  return (
    <div className="li">
      <span className="a">
        <b>A company with this UEN already exists</b>
        <span>
          {companyName} is already in Oakportal, so no new company was made. The BizFile is saved in the{" "}
          <Link href={"/documents/vault/" + documentId}>document vault</Link>.
        </span>
        <span className="acts">
          <Button variant="primary" size="sm" onClick={review} disabled={pending}>
            {pending ? "Opening the review" : "Review for this company"}
          </Button>
          <ButtonLink href={"/companies/" + companyId} size="sm">
            Open company
          </ButtonLink>
        </span>
        {error ? (
          <p role="alert" className="foot-note">
            {error}
          </p>
        ) : null}
      </span>
    </div>
  );
}
