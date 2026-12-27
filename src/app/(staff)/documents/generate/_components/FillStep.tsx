"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DocumentTab } from "@/components/ui/document-tab-types";
import { DocumentTabs } from "@/components/ui/DocumentTabs";
import { batchStateOf } from "../_lib/batch-state-of";
import { keepBoxClear } from "../../_live/_lib/keep-box-clear";
import { companyStanding } from "../_lib/company-standing";
import type { DocumentAt } from "../_lib/document-at";
import type { DocumentPlace, SoughtPlace } from "../_lib/document-place";
import { documentPlaceOf } from "../_lib/document-place-of";
import { lacksAgreement } from "../_lib/lacks-agreement";
import { nextWithBlanks } from "../_lib/next-with-blanks";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import { useStaysPut } from "../_lib/use-stays-put";
import type { WizardState } from "../_lib/wizard-types";
import { BatchOverview } from "./BatchOverview";
import { CompanySwitch } from "./CompanySwitch";
import { MissingAgreement } from "./MissingAgreement";
import { SetupAgreementCard } from "./SetupAgreementCard";
import { SetupDesk } from "./SetupDesk";
import { SetupNotices } from "./SetupNotices";

export interface FillStepProps {
  at: DocumentAt;
  onAt: (at: DocumentAt) => void;
  /** The place somebody asked to be brought to, by the overview, Next blank or the bar beside Generate; null once they went elsewhere by themselves. */
  sought: SoughtPlace | null;
  onGo: (to: DocumentPlace) => void;
  /** Leaves the batch, which is kept, for a new agreement; null for somebody who may not start one. */
  onStartAgreement: ((companyId: string) => void) | null;
  state: WizardState;
  latest: () => WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
  templateName: (id: string) => string;
  companyName: (id: string) => string;
  userId: string | null;
  /** The drafts are being started: what is on the screen now is what they get, so nothing can be typed. */
  busy: boolean;
  /** Why the documents cannot be made, over the document (StopLine). */
  reason?: ReactNode;
}

const PANEL = "fill-panel";
const LOW = 560;

// Step 3: every document of the batch before it is made, one at a time in the live editor, as tabs joined to its page, under an overview of them all with the list of the companies in its line. The documents of the
// company on the screen are read first.
export function FillStep({ at, onAt, sought, onGo, onStartAgreement, state, latest, change, documents, templateName, companyName, userId, busy, reason }: FillStepProps) {
  const known = documents.companies[at.companyId];
  // What was read before anybody looked is not shown: it is read again first.
  const company = known?.ahead ? undefined : known;
  const one = company?.documents.find(({ templateId }) => templateId === at.templateId);
  const next = nextWithBlanks(state, documents.companies, at);
  const top = useRef<HTMLDivElement>(null);
  const staysPut = useStaysPut(top);
  const isMade = one !== undefined;
  // A place in the document is found by its desk; without one, this is the top of the document.
  useEffect(() => {
    if (!sought || ((sought.key || sought.blank) && isMade)) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
    // Once for each time somebody asks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sought]);
  // A low window (200% zoom) has no room for the paper under the head of the page, so the step opens at the document there, after its heading took the focus; not when somebody uses the page by then.
  // The button of a document that cannot be made yet is never under the bar.
  const isRead = company !== undefined;
  const hasOpened = useRef(false);
  useEffect(() => {
    if (!isRead) return;
    const timer = setTimeout(() => {
      if (!hasOpened.current && window.innerHeight <= LOW && !staysPut()) top.current?.scrollIntoView({ block: "start" });
      hasOpened.current = true;
      const way = top.current?.querySelector(".doc-panel .btn");
      if (way) keepBoxClear(way);
    });
    return () => clearTimeout(timer);
  }, [isRead, at.companyId, at.templateId, staysPut]);
  const stateOf = batchStateOf(state, documents, at);
  const tabs = state.templateIds.map((id): DocumentTab => {
    const { kind, word, count } = stateOf({ companyId: at.companyId, templateId: id });
    return { id, name: templateName(id), note: word, state: kind === "done" ? "done" : kind === "reading" || kind === "new" ? "none" : "todo", ...(count > 0 ? { count } : {}) };
  });
  return (
    <div className="fill-step" inert={busy}>
      <BatchOverview
        companyIds={state.companyIds}
        templateIds={state.templateIds}
        companyName={companyName}
        templateName={templateName}
        stateOf={stateOf}
        at={at}
        onGo={(to, is) => onGo(documentPlaceOf(state, documents.companies[to.companyId], to, is))}
      >
        <CompanySwitch
          companies={state.companyIds.map((id) => ({ id, name: companyName(id), ...companyStanding(state.templateIds.map((templateId) => stateOf({ companyId: id, templateId }))) }))}
          companyId={at.companyId}
          onCompany={(companyId) => onAt({ companyId, templateId: at.templateId })}
        />
      </BatchOverview>
      {reason}
      <div ref={top} tabIndex={-1} className="fill-document" role="group" aria-label={templateName(at.templateId) + " for " + companyName(at.companyId)}>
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
          {tabs.length > 1 ? <DocumentTabs documents={tabs} current={at.templateId} panelId={PANEL} onSelect={(templateId) => onAt({ companyId: at.companyId, templateId })} /> : null}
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
                nextDocument={next && { name: templateName(next.templateId) + (next.companyId === at.companyId ? "" : " for " + companyName(next.companyId)), onGo: () => onGo({ ...next, blank: true }) }}
                sought={sought}
              />
            ) : documents.error ? null : company && !documents.stale && documents.loading !== at.companyId && lacksAgreement(company, at.templateId) ? (
              <MissingAgreement document={templateName(at.templateId)} company={companyName(at.companyId)} onStart={onStartAgreement && (() => onStartAgreement(at.companyId))} onLook={() => void documents.read(at.companyId)} />
            ) : company && !documents.stale && documents.loading !== at.companyId ? (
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
    </div>
  );
}
