"use client";

import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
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

// Which of the company's service agreements this document is for, for a template that prints one. Without any there is a link to start one, in a tab of its own so that this
// batch stays open.
export function SetupAgreementCard({ at, company, companyName, change, documents }: SetupAgreementCardProps) {
  const pick = Object.hasOwn(company.agreements, at.templateId) ? company.agreements[at.templateId]! : null;
  if (!pick?.readable) return null;
  const read = () => void documents.read(at.companyId);
  if (pick.options.length === 0)
    return (
      <Card title="Service agreement" subtitle={companyName + " has none yet."}>
        <div className="acts">
          <ButtonLink href={"/money/agreements/new?companyId=" + at.companyId} target="_blank" rel="noopener">
            Start an agreement
          </ButtonLink>
          <Button onClick={read}>Look again</Button>
        </div>
      </Card>
    );
  return (
    <Card title="Service agreement" subtitle="Its services, fees and companies are what this document prints.">
      <Field label={"Agreement of " + companyName}>
        <SelectInput
          value={pick.chosen ?? ""}
          options={[...(pick.chosen === null ? [{ value: "", label: "Choose…" }] : []), ...pick.options.map(({ id, title, agreementDate, status }) => ({ value: id, label: title + ", " + formatDayKey(agreementDate) + (status === "DRAFT" ? " (draft)" : "") }))]}
          onChange={(event) => {
            const agreementId = event.target.value;
            if (agreementId === "") return;
            change((now) => ({ ...now, own: setOwnDocument(now.own, at, { ...ownAnswers(now.own, at), agreementId }) }));
            read();
          }}
        />
      </Field>
    </Card>
  );
}
