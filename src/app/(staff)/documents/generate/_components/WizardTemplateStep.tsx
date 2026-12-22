"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Chip, describeEmpty, EmptyState, Pager, SearchField, SegmentedControl } from "@/components/ui";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { WORD_TEMPLATE_HINT, WORD_TEMPLATE_LABEL } from "@/lib/templates/word-template-notes";
import { fieldLabel } from "@/lib/labels/field-label";
import { pageTemplates, TEMPLATE_PAGE_SIZE } from "../_lib/page-templates";
import type { WizardPreset, WizardTemplate } from "../_lib/wizard-types";
import { SelectedCompanyChips } from "./SelectedCompanyChips";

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

// Step 1: pick the templates, 20 to a page. Presets add a set in one click; Added removes a template again. The chosen ones stay in view
// as chips and under "Selected", whatever page, category or search is showing.
export function WizardTemplateStep(props: WizardTemplateStepProps) {
  const { templates, presets, selectedIds, category, query } = props;
  const categories = ["All", ...new Set(templates.map((template) => template.category))];
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"all" | "selected">("all");
  const shown = pageTemplates(templates, category, query, view === "selected", selectedIds, page);
  const nothingSelected = view === "selected" && selectedIds.length === 0;
  const empty = describeEmpty({
    noun: "templates",
    search: query,
    filters: category === "All" ? [] : ["Category: " + fieldLabel(category)],
    firstRun: { title: "No templates yet", hint: "Documents are made from templates, so add one first." },
  });
  return (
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
        <SegmentedControl
          label="Templates to show"
          compact
          value={view}
          onChange={(value) => {
            setPage(1);
            setView(value === "selected" ? "selected" : "all");
          }}
          items={[
            { value: "all", label: "All" },
            { value: "selected", label: "Selected (" + selectedIds.length + ")" },
          ]}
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
      <SelectedCompanyChips companies={templates.filter((template) => selectedIds.includes(template.id))} onRemove={props.onToggle} label="Chosen templates" />
      {templates.length === 0 ? (
        <>
          <EmptyState title="No templates yet" description="Documents are made from templates, so add one first." />
          <p className="foot-note">
            <Link href="/setup/templates">Set up templates</Link>
          </p>
        </>
      ) : shown.total === 0 ? (
        <EmptyState
          title={nothingSelected ? "No templates selected" : empty.title}
          description={nothingSelected ? "Add a template under All." : empty.hint}
          action={
            nothingSelected ? null : (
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
            )
          }
        />
      ) : (
        <div className="list">
          {shown.rows.map((template) => {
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
      <Pager page={shown.page} pageSize={TEMPLATE_PAGE_SIZE} total={shown.total} baseHref="" noun={["template", "templates"]} label="Template pages" onPage={setPage} />
    </section>
  );
}
