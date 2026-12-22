import { Card } from "@/components/ui";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { DocumentPlan } from "../_lib/section-plan";
import type { WizardCompany } from "../_lib/wizard-types";

export interface ReviewSectionsCardProps {
  plan: readonly DocumentPlan[];
  companies: readonly WizardCompany[];
}

// The sections each company's documents will have, before they are made. Nothing shows when no template has sections.
export function ReviewSectionsCard({ plan, companies }: ReviewSectionsCardProps) {
  const sectioned = plan.filter(({ decisions }) => decisions.length > 0);
  if (sectioned.length === 0) return null;
  return (
    <Card title="Sections" subtitle="What each document will have">
      {companies.map((company) => (
        <section key={company.id} className="people-block" aria-label={"Sections for " + company.name}>
          <h3 className="people-heading">{company.name}</h3>
          <div className="list">
            {sectioned
              .filter(({ companyId }) => companyId === company.id)
              .map(({ template, decisions }) => {
                const names = (on: boolean) => (template.sections ?? []).filter(({ attrs }) => decisions.some((one) => one.id === attrs.id && one.on === on)).map(({ attrs }) => sectionLabel(attrs.title)).join(", ");
                return (
                  <div key={template.id} className="li">
                    <span className="a">
                      <b>{template.name}</b>
                      <span>{names(true) ? "With: " + names(true) : "No sections are on"}</span>
                      {names(false) ? <span>{"Left out: " + names(false)}</span> : null}
                    </span>
                  </div>
                );
              })}
          </div>
        </section>
      ))}
    </Card>
  );
}
