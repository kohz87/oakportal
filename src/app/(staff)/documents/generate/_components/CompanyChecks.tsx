"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { countNoun } from "@/lib/labels/count-noun";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { DocumentAt } from "../_lib/document-at";
import { documentState } from "../_lib/document-state";
import { documentStops } from "../_lib/document-stops";
import { lacksAgreement } from "../_lib/lacks-agreement";
import { lostText } from "../_lib/lost-text";
import { missingAgreementText } from "../_lib/missing-agreement-text";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import type { WizardState } from "../_lib/wizard-types";
import { AskWhoMayStart } from "./AskWhoMayStart";

export interface CompanyChecksProps {
  state: WizardState;
  documents: SetupDocuments;
  companyName: (id: string) => string;
  templateName: (id: string) => string;
  /** Leaves the batch, which is kept, for a new agreement of this company; null for somebody who may not start one. */
  onStart: ((companyId: string) => void) | null;
  /** Goes on to the step where it is settled. */
  onGo: (at: DocumentAt) => void;
}

// Beside the choice of companies: which document cannot be made for which company, before anything is filled in, by the same answer the next step gives (documentState). A missing service agreement is said
// once, for all companies that have none.
export function CompanyChecks({ state, documents, companyName, templateName, onStart, onGo }: CompanyChecksProps) {
  const all = state.companyIds.flatMap((companyId) =>
    state.templateIds.map((templateId) => {
      const at = { companyId, templateId };
      const company = documents.companies[companyId];
      return { at, company, is: documentState({ state, company, at, view: documents.viewOf(at).view, hasFailed: documents.hasFailed(companyId) }).kind };
    }),
  );
  const stopped = all.filter(({ is }) => is === "stopped" || is === "lost");
  const lacking = stopped.filter(({ at, company }) => lacksAgreement(company!, at.templateId));
  const without = [...new Set(lacking.map(({ at }) => at.companyId))];
  const others = stopped.filter((one) => !lacking.includes(one));
  const reading = all.filter(({ is }) => is === "reading").length;
  const failed = all.filter(({ is }) => is === "failed").length;
  const start = (companyId: string) =>
    onStart ? (
      <Button size="sm" aria-label={"Start an agreement: " + companyName(companyId)} onClick={() => onStart(companyId)}>
        Start an agreement
      </Button>
    ) : null;
  return (
    <Card title="Can they be made?" className="checks">
      {stopped.length > 0 ? (
        <ul className="list check-list">
          {without.length > 0 ? (
            <li>
              <p>{missingAgreementText(without.map((id) => shortCompanyName(companyName(id))), [...new Set(lacking.map(({ at }) => templateName(at.templateId)))])}</p>
              {without.length === 1 ? (
                start(without[0]!)
              ) : (
                <ul className="check-names">
                  {without.map((id) => (
                    <li key={id}>
                      <span>{companyName(id)}</span>
                      {start(id)}
                    </li>
                  ))}
                </ul>
              )}
              {onStart ? null : <AskWhoMayStart />}
            </li>
          ) : null}
          {others.map(({ at, company, is }) => (
            <li key={at.companyId + "|" + at.templateId}>
              {(is === "lost" ? [lostText(templateName(at.templateId), companyName(at.companyId))] : documentStops(company!, at.templateId)).map((line) => (
                <p key={line}>{line}</p>
              ))}
              <Button size="sm" aria-label={"Settle it in the next step: " + templateName(at.templateId) + " for " + companyName(at.companyId)} onClick={() => onGo(at)}>
                {(company!.agreements[at.templateId]?.options.length ?? 0) > 1 ? "Choose it in the next step" : "Settle it in the next step"}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="sub" role="status">
        {reading > 0
          ? "Checking " + countNoun(reading, "document") + "…"
          : failed > 0
            ? countNoun(failed, "document") + " could not be checked. The next step tries again."
            : stopped.length === 0
              ? "Nothing is missing before you fill them in."
              : all.length > stopped.length
                ? "Nothing else is missing before you fill them in."
                : ""}
      </p>
    </Card>
  );
}
