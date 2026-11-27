"use client";

import Link from "next/link";
import { Button, Chip, EmptyState, SearchBox } from "@/components/ui";
import { fieldLabel } from "../_lib/field-label";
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
  return (
    <section className="card" aria-label="Documents">
      <div className="tools">
        <SearchBox
          placeholder="Search templates by name"
          value={query}
          onChange={(event) => props.onQuery(event.target.value)}
        />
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
          <EmptyState title="No templates yet" description="Documents are made from Word templates, so add one first." />
          <p className="foot-note">
            <Link href="/setup/templates">Set up templates</Link>
          </p>
        </>
      ) : visible.length === 0 ? (
        <EmptyState title="No templates match" description="Try another search or category." />
      ) : (
        <div className="list">
          {visible.map((template) => {
            const picked = selectedIds.includes(template.id);
            return (
              <div key={template.id} className="li">
                <span className="a">
                  <b>{template.name}</b>
                  <span>{fieldLabel(template.category)}</span>
                </span>
                <Button size="sm" icon={picked ? undefined : "plus"} onClick={() => props.onToggle(template.id)}>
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

