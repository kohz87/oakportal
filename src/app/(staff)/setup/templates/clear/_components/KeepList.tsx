"use client";

import { useState } from "react";
import { describeEmpty, EmptyState, SearchField, SegmentedControl } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import type { ClearResult } from "@/lib/templates/clear/clear-result";
import { kindOfCategory } from "@/lib/templates/library/kind-of-category";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import type { ClearFacts, RecordIds } from "@/lib/templates/clear/clear-types";
import { TEMPLATE_CATEGORY_LABELS } from "../../../_lib/template-options";
import { KeepRow } from "./KeepRow";

export interface KeepListProps {
  facts: ClearFacts;
  result: ClearResult;
  ticked: RecordIds;
  onTemplate: (id: string) => void;
  onSection: (id: string) => void;
}

const PAGE = 20;

// Every template and section with a box: ticked stays. One that stays whatever is ticked says why, and its box cannot be changed.
export function KeepList({ facts, result, ticked, onTemplate, onSection }: KeepListProps) {
  const [kind, setKind] = useState("templates");
  const [query, setQuery] = useState("");
  const all =
    kind === "templates"
      ? facts.templates.map((one) => ({ id: one.id, name: one.name, kind: TEMPLATE_CATEGORY_LABELS[one.category] ?? one.category, note: one.lock ?? one.suggested, fixed: one.lock !== null, stays: one.lock !== null || ticked.templateIds.includes(one.id) }))
      : facts.sections.map((one) => ({ id: one.id, name: one.name, kind: SECTION_KINDS[kindOfCategory(one.category)].label, note: result.because[one.id] ?? null, fixed: result.because[one.id] !== undefined, stays: result.because[one.id] !== undefined || ticked.sectionIds.includes(one.id) }));
  // What always stays comes first, then what is ticked to begin with; a tick never moves a row.
  const first = new Set([...facts.templates.filter((one) => one.lock !== null), ...facts.sections.filter((one) => one.lock !== null)].map((one) => one.id));
  const second = new Set(facts.templates.filter((one) => one.suggested !== null).map((one) => one.id));
  const rows = [...all.filter((row) => first.has(row.id)), ...all.filter((row) => second.has(row.id)), ...all.filter((row) => !first.has(row.id) && !second.has(row.id))];
  const wanted = query.trim().toLowerCase();
  const found = rows.filter((row) => row.name.toLowerCase().includes(wanted));
  const noun: [string, string] = kind === "templates" ? ["template", "templates"] : ["section", "sections"];
  const paged = usePagedRows(found, noun, kind + "|" + wanted, PAGE);
  const empty = describeEmpty({ noun: noun[1], search: query, filters: [], firstRun: { title: "No " + noun[1] + " here", hint: "There is nothing to remove." } });
  return (
    <section className="card" aria-label="What stays">
      <div className="card-h">
        <h2>What stays</h2>
      </div>
      <div className="tools">
        <SegmentedControl
          label="Templates or sections"
          compact
          items={[
            { value: "templates", label: "Templates", count: facts.templates.length },
            { value: "sections", label: "Sections", count: facts.sections.length },
          ]}
          value={kind}
          onChange={setKind}
        />
        <SearchField placeholder={"Search " + noun[1]} value={query} onChange={setQuery} />
      </div>
      {found.length === 0 ? (
        <EmptyState title={empty.title} description={empty.hint} />
      ) : (
        <div className="list">
          {paged.rows.map((row) => (
            <KeepRow key={row.id} {...row} onToggle={() => (kind === "templates" ? onTemplate(row.id) : onSection(row.id))} />
          ))}
        </div>
      )}
      {paged.pager}
    </section>
  );
}
