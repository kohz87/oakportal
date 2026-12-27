"use client";

import { Card } from "@/components/ui/Card";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { formatDayKey } from "@/lib/time/format-day-key";
import type { DocumentAt } from "../_lib/document-at";
import { ownAnswers } from "../_lib/own-answers";
import { setOwnDocument } from "../_lib/set-own-document";
import type { OpenedCompany } from "../_lib/setup-types";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import type { WizardState } from "../_lib/wizard-types";

export interface SetupAgreementCardProps {
  at: DocumentAt;
  company: OpenedCompany;
  companyName: string;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
}

// Which of the company's service agreements this document is for, for a template that prints one. Each is named whole. Without any there is nothing to
// choose, and MissingAgreement says so.
export function SetupAgreementCard({ at, company, companyName, change, documents }: SetupAgreementCardProps) {
  const pick = Object.hasOwn(company.agreements, at.templateId) ? company.agreements[at.templateId]! : null;
  if (!pick?.readable || pick.options.length === 0) return null;
  const read = () => void documents.read(at.companyId);
  const choose = (agreementId: string) => {
    change((now) => {
      const { people, peopleOrder, ...mine } = ownAnswers(now.own, at);
      // Whom the other agreement's lists were changed to says nothing about this one.
      const kept = <T,>(lists: Record<string, T> = {}) => Object.fromEntries(Object.entries(lists).filter(([list]) => !isAgreementRepeat(listRepeat(list))));
      return { ...now, own: setOwnDocument(now.own, at, { ...mine, people: kept(people), peopleOrder: kept(peopleOrder), agreementId }) };
    });
    read();
  };
  return (
    <Card title="Service agreement" subtitle="Its services, fees and companies are what this document prints.">
      <fieldset className="agreement-picks">
        <legend>Agreement of {companyName}</legend>
        {pick.options.map(({ id, title, agreementDate, status }) => (
          <label key={id} className="li wiz-pick">
            <input type="radio" name={"agreement-" + at.companyId + "-" + at.templateId} value={id} checked={pick.chosen === id} onChange={() => choose(id)} />
            <span className="a">
              <b>{title}</b>
              <span>{formatDayKey(agreementDate) + (status === "DRAFT" ? ", draft" : "")}</span>
            </span>
          </label>
        ))}
      </fieldset>
    </Card>
  );
}
