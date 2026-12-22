"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui";
import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { companyDifference } from "../_lib/company-difference";
import type { DocumentPlan } from "../_lib/section-plan";
import { sectionReason } from "../_lib/section-reason";
import { setSectionTick } from "../_lib/set-section-tick";
import type { WizardCompany, WizardTemplate } from "../_lib/wizard-types";
import { CompanySectionsDialog } from "./CompanySectionsDialog";
import { SectionTickRow } from "./SectionTickRow";

export interface SectionsCardProps {
  template: WizardTemplate;
  companies: readonly WizardCompany[];
  /** Each document of the batch, with the sections it will have. */
  plan: readonly DocumentPlan[];
  ticks: BatchSectionTicks;
  loading: boolean;
  error: string | null;
  labelOf: (key: string) => string;
  onChange: (ticks: BatchSectionTicks) => void;
}

// One template's sections: ticked once for the batch, then one line per company with only what differs, and a Change button. With a single
// company its own result is shown and there is no list. Nothing shows for a template without sections.
export function SectionsCard({ template, companies, plan, ticks, loading, error, labelOf, onChange }: SectionsCardProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { sections = [], id: templateId } = template;
  if (sections.length === 0) return null;
  const documents = companies.flatMap((company) => plan.filter((one) => one.template.id === templateId && one.companyId === company.id).map(({ decisions }) => ({ company, decisions })));
  const single = documents.length === 1 ? documents[0] : undefined;
  const open = documents.find(({ company }) => company.id === openId);
  // With one company its tick and the batch's are the same thing, so an older tick of its own gives way.
  const tick = (sectionId: string, on: boolean | null) => {
    const next = setSectionTick(ticks, { templateId, sectionId }, on);
    onChange(single ? setSectionTick(next, { templateId, sectionId, companyId: single.company.id }, null) : next);
  };
  const tickCompany = (companyId: string, sectionIds: readonly string[], on: boolean | null) =>
    onChange(sectionIds.reduce((kept, sectionId) => setSectionTick(kept, { templateId, sectionId, companyId }, on), ticks));
  return (
    <Card title="Sections" subtitle={template.name}>
      <div className="list">
        {sections.map(({ attrs }) => {
          const batch = ticks.batch[templateId]?.[attrs.id];
          const decision = single?.decisions.find(({ id }) => id === attrs.id);
          const rule = attrs.use === "required" ? null : wholeRule(attrs);
          const ruled = rule !== null;
          const varies = ruled && batch === undefined && !single;
          const reason = decision
            ? decision.by === "person" || decision.by === "batch" ? "Your tick" : sectionReason(attrs, decision, labelOf)
            : attrs.use === "required" ? "Required" : batch !== undefined ? "Your tick for the batch" : varies ? "Decided for each company by " + labelOf(rule?.field ?? "") : "Template default";
          const ticked = decision ? decision.by === "person" || decision.by === "batch" : batch !== undefined;
          return (
            <SectionTickRow key={attrs.id} section={attrs} on={decision ? decision.on : varies || (batch ?? attrs.use !== "off")} mixed={varies} reason={reason} onChange={(on) => tick(attrs.id, on)}>
              {ruled && ticked ? (
                <Button size="sm" aria-label={"Use the rule for " + sectionLabel(attrs.title)} onClick={() => tick(attrs.id, null)}>
                  Use the rule
                </Button>
              ) : null}
            </SectionTickRow>
          );
        })}
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : loading ? (
        <p className="foot-note" role="status">
          Checking the company records…
        </p>
      ) : null}
      {single ? null : (
        <section className="sec-companies" aria-label={"Sections by company for " + template.name}>
          <div>
            <h3 className="people-heading">Companies</h3>
            <p className="foot-note">Each line shows what is different for that company.</p>
          </div>
          <div className="list">
            {documents.map(({ company, decisions }) => (
              <div key={company.id} className="li">
                <span className="a">
                  <b>{company.name}</b>
                  <span>{companyDifference(sections, decisions)}</span>
                </span>
                <Button size="sm" aria-label={"Change sections for " + company.name} onClick={() => setOpenId(company.id)}>
                  Change
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
      {open ? (
        <CompanySectionsDialog
          companyName={open.company.name}
          templateName={template.name}
          sections={sections}
          decisions={open.decisions}
          labelOf={labelOf}
          onTick={(sectionId, on) => tickCompany(open.company.id, [sectionId], on)}
          onReset={() => tickCompany(open.company.id, sections.map(({ attrs }) => attrs.id), null)}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </Card>
  );
}
