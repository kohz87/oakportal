"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { companyBlanks } from "../_lib/company-blanks";
import { documentBlanks } from "../_lib/document-blanks";
import type { DocumentAt } from "../_lib/document-at";
import { nextWithBlanks } from "../_lib/next-with-blanks";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import type { WizardState } from "../_lib/wizard-types";
import { DocumentSwitch } from "./DocumentSwitch";
import { SetupDesk } from "./SetupDesk";
import { SetupNotices } from "./SetupNotices";

export interface FillStepProps {
  at: DocumentAt;
  onAt: (at: DocumentAt) => void;
  state: WizardState;
  latest: () => WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
  templateName: (id: string) => string;
  companyName: (id: string) => string;
  userId: string | null;
  /** The drafts are being started: what is on the screen now is what they get, so nothing can be typed. */
  busy: boolean;
  /** Set when "Next: signing" led to this document's first blank; another number each time. */
  lead?: number | null;
}

// Step 2: every document of the batch before it is made, one at a time in the live editor, with a switch between them. The documents of a company are read when it
// is first shown.
export function FillStep({ at, onAt, state, latest, change, documents, templateName, companyName, userId, busy, lead = null }: FillStepProps) {
  const company = documents.companies[at.companyId];
  const one = company?.documents.find(({ templateId }) => templateId === at.templateId);
  const next = nextWithBlanks(state, documents.companies, at);
  const byBlank = useRef<DocumentAt | null>(null);
  const blanksOf = (companyId: string, templateId: string) => {
    const known = documents.companies[companyId]?.documents.find((document) => document.templateId === templateId);
    return known ? documentBlanks(known.live) : null;
  };
  const show = (to: DocumentAt, blank = false) => {
    byBlank.current = blank ? to : null;
    onAt(to);
  };
  return (
    <div className="fill-step" inert={busy}>
      <DocumentSwitch
        companies={state.companyIds.map((id) => ({ id, name: companyName(id), blanks: companyBlanks(state.templateIds.map((templateId) => blanksOf(id, templateId))) }))}
        documents={state.templateIds.map((id) => ({ id, name: templateName(id), blanks: blanksOf(at.companyId, id) }))}
        companyId={at.companyId}
        templateId={at.templateId}
        onCompany={(companyId) => show({ companyId, templateId: at.templateId })}
        onDocument={(templateId) => show({ companyId: at.companyId, templateId })}
      />
      {documents.error ? (
        <div className="li boxed" role="alert">
          <span className="a form-error">{documents.error}</span>
          <Button size="sm" onClick={documents.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {company && one ? (
        <>
          <SetupNotices at={at} company={company} state={state} change={change} documents={documents} nameOf={(of) => templateName(of.templateId) + " for " + companyName(of.companyId)} templateName={templateName} />
          <SetupDesk
            key={at.companyId + "/" + at.templateId}
            at={at}
            one={one}
            company={company}
            state={state}
            latest={latest}
            change={change}
            documents={documents}
            nameOf={templateName}
            userId={userId}
            onNextDocument={next ? () => show(next, true) : null}
            startAtBlank={lead !== null || (byBlank.current?.companyId === at.companyId && byBlank.current.templateId === at.templateId)}
            lead={lead}
          />
        </>
      ) : documents.error ? null : company && !documents.stale && documents.loading === null ? (
        <Card title={templateName(at.templateId)}>
          <p>This document cannot be made yet.</p>
          {company.problems.map(({ message }) => (
            <p key={message} className="form-error" role="alert">
              {message}
            </p>
          ))}
        </Card>
      ) : (
        <p className="sub" role="status">
          Reading the records and writing the documents…
        </p>
      )}
    </div>
  );
}
