import Link from "next/link";
import { Card } from "@/components/ui";
import type { FinancialView } from "@/server/vault/financial/financial-types";
import { approveFinancialAction } from "../../actions/approve-financial-action";
import { readFinancialAction } from "../../actions/read-financial-action";
import { saveFinancialAction } from "../../actions/save-financial-action";
import type { FinancialPanelMode } from "./financial-panel-mode";
import { FinancialReadButton } from "./FinancialReadButton";
import { FinancialReviewForm } from "./FinancialReviewForm";

export interface FinancialSectionProps {
  documentId: string;
  mode: Exclude<FinancialPanelMode, "none">;
  view: FinancialView | null;
  aiAvailable: boolean;
  // Where "Enter the details by hand" goes (the same page with the form open).
  byHandHref: string;
}

// The financial card of a vault document: the review form (read by AI or typed by hand) and the read button.
export function FinancialSection({ documentId, mode, view, aiAvailable, byHandHref }: FinancialSectionProps) {
  const approved = view?.reviewStatus === "APPROVED";
  // A new reading (or a person's save) replaces the lines, so the form starts again from the saved reading.
  const formKey = view ? view.totalCents + "|" + view.lines.map((line) => line.id).join(",") : "none";
  return (
    <Card title="Financial details" subtitle="Invoice, receipt or bill. Check the amounts, then approve.">
      <div className="stack">
        {approved ? null : <FinancialReadButton documentId={documentId} available={aiAvailable} readAction={readFinancialAction} />}
        {mode === "form" ? (
          <FinancialReviewForm
            key={formKey}
            documentId={documentId}
            initial={view}
            saveAction={saveFinancialAction}
            approveAction={approveFinancialAction}
          />
        ) : (
          <p className="mut">
            Not an invoice or receipt? Leave this. Or <Link href={byHandHref}>enter the details by hand</Link>.
          </p>
        )}
        {view?.approvedByName ? <p className="mut">Approved by {view.approvedByName}.</p> : null}
      </div>
    </Card>
  );
}
