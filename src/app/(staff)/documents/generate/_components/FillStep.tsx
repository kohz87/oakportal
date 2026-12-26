"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DocumentTab } from "@/components/ui/document-tab-types";
import { DocumentTabs } from "@/components/ui/DocumentTabs";
import { cannotBeMade } from "../_lib/cannot-be-made";
import { companyBlanks } from "../_lib/company-blanks";
import type { DocumentAt } from "../_lib/document-at";
import { documentToDo } from "../_lib/document-to-do";
import { nextWithBlanks } from "../_lib/next-with-blanks";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import type { WizardState } from "../_lib/wizard-types";
import { CompanySwitch } from "./CompanySwitch";
import { SetupAgreementCard } from "./SetupAgreementCard";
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
}

const PANEL = "fill-panel";

// Step 3: every document of the batch before it is made, one at a time in the live editor, as tabs joined to its page, under a list of the companies. The documents of a
// company are read when it is first shown.
export function FillStep({ at, onAt, state, latest, change, documents, templateName, companyName, userId, busy }: FillStepProps) {
  const company = documents.companies[at.companyId];
  const one = company?.documents.find(({ templateId }) => templateId === at.templateId);
  const next = nextWithBlanks(state, documents.companies, at);
  const byBlank = useRef<DocumentAt | null>(null);
  // One that cannot be made has no number: nothing filled in here completes it.
  const blanksOf = (companyId: string, templateId: string) => {
    const known = documents.companies[companyId];
    return known && cannotBeMade(known, templateId) ? null : documentToDo(state, known, { companyId, templateId });
  };
  const tabs = state.templateIds.map((id): DocumentTab => {
    const blanks = blanksOf(at.companyId, id);
    const unopened = blanks === 0 && id !== at.templateId && documents.viewOf({ companyId: at.companyId, templateId: id }).view === "new";
    return { id, name: templateName(id), ...(company && cannotBeMade(company, id) ? { state: "todo", note: "Cannot be made yet" } : blanks === null ? { state: "none" } : unopened ? { state: "none", note: "Not opened yet" } : blanks > 0 ? { state: "todo", note: blanks + " to fill in", count: blanks } : { state: "done", note: "Complete" }) };
  });
  const show = (to: DocumentAt, blank = false) => {
    byBlank.current = blank ? to : null;
    onAt(to);
  };
  return (
    <div className="fill-step" inert={busy}>
      <CompanySwitch
        companies={state.companyIds.map((id) => ({ id, name: companyName(id), blanks: companyBlanks(state.templateIds.map((templateId) => blanksOf(id, templateId))) }))}
        companyId={at.companyId}
        onCompany={(companyId) => show({ companyId, templateId: at.templateId })}
      />
      {documents.error ? (
        <div className="li boxed" role="alert">
          <span className="a form-error">{documents.error}</span>
          <Button size="sm" onClick={documents.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {company && one ? <SetupNotices at={at} company={company} state={state} change={change} documents={documents} nameOf={(of) => templateName(of.templateId) + " for " + companyName(of.companyId)} templateName={templateName} /> : null}
      <div className="fill-desk">
        {tabs.length > 1 ? <DocumentTabs documents={tabs} current={at.templateId} panelId={PANEL} onSelect={(templateId) => show({ companyId: at.companyId, templateId })} /> : null}
        <div id={PANEL} className="fill-panel" {...(tabs.length > 1 ? { role: "tabpanel", "aria-labelledby": "doc-tab-" + at.templateId } : {})}>
          {company && one ? (
            <SetupDesk
              key={at.companyId + "/" + at.templateId}
              at={at}
              one={one}
              company={company}
              companyName={companyName(at.companyId)}
              state={state}
              latest={latest}
              change={change}
              documents={documents}
              nameOf={templateName}
              userId={userId}
              onNextDocument={next ? () => show(next, true) : null}
              startAtBlank={byBlank.current?.companyId === at.companyId && byBlank.current.templateId === at.templateId}
            />
          ) : documents.error ? null : company && !documents.stale && documents.loading === null ? (
            <>
              <Card title={templateName(at.templateId)} className="doc-panel">
                <p>This document cannot be made yet.</p>
                {company.problems.filter((problem) => (problem.templateId ?? at.templateId) === at.templateId).map(({ message }) => (
                  <p key={message} className="form-error" role="alert">
                    {message}
                  </p>
                ))}
              </Card>
              <div className="live-side">
                <SetupAgreementCard at={at} company={company} companyName={companyName(at.companyId)} change={change} documents={documents} />
              </div>
            </>
          ) : (
            <div className="card doc-panel">
              <p className="sub" role="status">
                Reading the records and writing the documents…
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
