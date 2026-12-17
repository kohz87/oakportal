"use client";

import Link from "next/link";
import { Button, Chip, describeEmpty, EmptyState, SearchField } from "@/components/ui";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { WORD_TEMPLATE_HINT, WORD_TEMPLATE_LABEL } from "@/lib/templates/word-template-notes";
import { fieldLabel } from "@/lib/labels/field-label";
import { filterTemplates } from "../_lib/filter-templates";
import type { WizardPreset, WizardTemplate } from "../_lib/wizard-types";

export interface WizardTemplateStepProps {
  templates: WizardTemplate[];
  presets: WizardPreset[];
  selectedIds: string[];
  category: string;
  query: string;
  onToggle: (id: string) => void;
  onPreset: (templateIds: string[]) => void;
  onCategory: (category: string) => void;
  onQuery: (query: string) => void;
}

// Step 1: pick the templates. Presets add a set in one click; Added removes a template again.
export function WizardTemplateStep(props: WizardTemplateStepProps) {
  const { templates, presets, selectedIds, category, query } = props;
  const categories = ["All", ...new Set(templates.map((template) => template.category))];
  const visible = filterTemplates(templates, category, query);
  const empty = describeEmpty({
    noun: "templates",
    search: query,
    filters: category === "All" ? [] : ["Category: " + fieldLabel(category)],
    firstRun: { title: "No templates yet", hint: "Documents are made from templates, so add one first." },
  });
  return (
    <section className="card" aria-label="Documents">
      <div className="tools">
        <SearchField placeholder="Search templates by name" value={query} onChange={props.onQuery} />
        <span className="acts">
          {presets.map((preset) => (
            <Button key={preset.id} size="sm" onClick={() => props.onPreset(preset.templateIds)}>
              Preset: {preset.name}
            </Button>
          ))}
        </span>
      </div>
      <div className="chips">
        {categories.map((value) => (
          <Chip key={value} selected={category === value} onClick={() => props.onCategory(value)}>
            {value === "All" ? "All" : fieldLabel(value)} {value === "All" ? templates.length : templates.filter((template) => template.category === value).length}
          </Chip>
        ))}
      </div>
      {templates.length === 0 ? (
        <>
          <EmptyState title="No templates yet" description="Documents are made from templates, so add one first." />
          <p className="foot-note">
            <Link href="/setup/templates">Set up templates</Link>
          </p>
        </>
      ) : visible.length === 0 ? (
        <EmptyState
          title={empty.title}
          description={empty.hint}
          action={
            <Button
              size="sm"
              onClick={() => {
                props.onQuery("");
                props.onCategory("All");
              }}
            >
              {empty.clearLabel}
            </Button>
          }
        />
      ) : (
        <div className="list">
          {visible.map((template) => {
            const picked = selectedIds.includes(template.id);
            return (
              <div key={template.id} className="li">
                <span className="a">
                  <b>{template.name}</b>
                  <span>{fieldLabel(template.category)}</span>
                  {template.wordTemplate ? (
                    <span>
                      {template.wordFileMissing
                        ? WORD_TEMPLATE_LABEL + ". " + WORD_TEMPLATE_HINT
                        : WORD_TEMPLATE_LABEL + ". " + wordTemplateNeedsText(template.wordNeeds ?? [])}
                    </span>
                  ) : null}
                </span>
                <Button size="sm" icon={picked ? undefined : "plus"} disabled={template.wordFileMissing || (template.wordNeeds?.length ?? 0) > 0} onClick={() => props.onToggle(template.id)}>
                  {picked ? "Added" : "Add"}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

