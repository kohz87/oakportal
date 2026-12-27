"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Chip, describeEmpty, EmptyState, Pager, SearchField } from "@/components/ui";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { fieldLabel } from "@/lib/labels/field-label";
import { pageTemplates, TEMPLATE_PAGE_SIZE } from "../_lib/page-templates";
import { templateAttention } from "../_lib/template-attention";
import type { WizardPreset, WizardTemplate } from "../_lib/wizard-types";
import { PickRow } from "./PickRow";
import { SelectedCard } from "./SelectedCard";
import { TemplatePreview } from "./TemplatePreview";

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

// Step 1: pick the templates, 20 to a page. Presets add a set in one click. The chosen ones stand beside the list, whatever page, category or search is showing.
export function WizardTemplateStep(props: WizardTemplateStepProps) {
  const { templates, presets, selectedIds, category, query } = props;
  const categories = ["All", ...new Set(templates.map((template) => template.category))];
  const [page, setPage] = useState(1);
  const [looked, setLooked] = useState<string | null>(null);
  const preview = templates.find((template) => template.id === looked) ?? null;
  const shown = pageTemplates(templates, category, query, page);
  const empty = describeEmpty({
    noun: "templates",
    search: query,
    filters: category === "All" ? [] : ["Category: " + fieldLabel(category)],
    firstRun: { title: "No templates yet", hint: "Documents are made from templates, so add one first." },
  });
  return (
    <div className="pick-step">
      <section className="card" aria-label="Documents">
        <div className="card-h">
          <h2>Documents</h2>
        </div>
        <div className="tools">
          <SearchField
            placeholder="Search templates by name"
            value={query}
            onChange={(next) => {
              setPage(1);
              props.onQuery(next);
            }}
          />
          {presets.length > 0 ? (
            <span className="acts">
              {presets.map((preset) => (
                <Button key={preset.id} size="sm" disabled={(preset.gone?.length ?? 0) >= preset.templateIds.length} onClick={() => props.onPreset(preset.templateIds)}>
                  Preset: {preset.name}
                </Button>
              ))}
            </span>
          ) : null}
        </div>
        {presets.flatMap((preset) =>
          preset.gone && preset.gone.length > 0
            ? [
                <p key={preset.id} className="foot-note">
                  Preset {preset.name}: {goneTemplatesText(preset.gone)}
                  {preset.gone.length < preset.templateIds.length ? " It adds the rest." : ""}
                </p>,
              ]
            : [],
        )}
        <div className="chips">
          {categories.map((value) => (
            <Chip
              key={value}
              selected={category === value}
              onClick={() => {
                setPage(1);
                props.onCategory(value);
              }}
            >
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
        ) : shown.total === 0 ? (
          <EmptyState
            title={empty.title}
            description={empty.hint}
            action={
              <Button
                size="sm"
                onClick={() => {
                  setPage(1);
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
            {shown.rows.map((template) => {
              const { id, name, category: kind } = template;
              const attention = templateAttention(template);
              return <PickRow key={id} name={name} kind={fieldLabel(kind)} attention={attention} picked={selectedIds.includes(id)} disabled={attention !== null} onToggle={() => props.onToggle(id)} onPreview={() => setLooked(id)} />;
            })}
          </div>
        )}
        <Pager page={shown.page} pageSize={TEMPLATE_PAGE_SIZE} total={shown.total} baseHref="" noun={["template", "templates"]} label="Template pages" onPage={setPage} />
      </section>
      <SelectedCard noun={["document", "documents"]} items={selectedIds.flatMap((id) => templates.filter((template) => template.id === id))} empty="Nothing yet. Add a document from the list." onRemove={props.onToggle} />
      <TemplatePreview template={preview} attention={preview && templateAttention(preview)} isPicked={looked !== null && selectedIds.includes(looked)} onToggle={() => looked !== null && props.onToggle(looked)} onClose={() => setLooked(null)} />
    </div>
  );
}
