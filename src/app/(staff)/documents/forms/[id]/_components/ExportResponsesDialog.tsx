"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { DateInput } from "@/components/ui/DateInput";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { TogglePill } from "@/components/ui/TogglePill";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { EXPORT_ROW_LIMIT } from "@/server/forms/export/export-row-limit";
import { buildExportHref } from "../_lib/build-export-href";
import { splitExportTags } from "../_lib/split-export-tags";

// Chooses what the Excel export holds. The primary action is a plain link to the export route, so it works without script; script only
// rebuilds that link as the choices change.
export function ExportResponsesDialog({
  formId,
  filter,
  ids,
  total,
  allCount,
  open,
  onClose,
  initialScope = "all",
}: {
  formId: string;
  filter: ResponseFilter;
  ids: readonly string[];
  /** How many responses the current filters match. */
  total: number;
  /** How many responses the form has in all. */
  allCount: number;
  open: boolean;
  onClose: () => void;
  initialScope?: "all" | "filtered" | "selected";
}) {
  const [scope, setScope] = useState<"all" | "filtered" | "selected">(initialScope);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [includeTags, setIncludeTags] = useState("");
  const [excludeTags, setExcludeTags] = useState("");
  const [drafts, setDrafts] = useState(false);
  const range = from !== "" && to !== "" && from > to ? "The start date is after the end date." : null;
  const href = buildExportHref(formId, {
    scope,
    filter,
    ids: [...ids],
    from,
    to,
    includeTags: splitExportTags(includeTags),
    excludeTags: splitExportTags(excludeTags),
    drafts,
  });
  return (
    <Dialog open={open} onClose={onClose} label="Export responses">
      <h2>Export to Excel</h2>
      <fieldset className="fs">
        <legend>Which responses</legend>
        <label className="check-row">
          <input type="radio" name="scope" value="all" checked={scope === "all"} onChange={() => setScope("all")} /> All {allCount} {allCount === 1 ? "response" : "responses"}
        </label>
        <label className="check-row">
          <input type="radio" name="scope" value="filtered" checked={scope === "filtered"} onChange={() => setScope("filtered")} /> Current filters ({total})
        </label>
        <label className="check-row">
          <input
            type="radio"
            name="scope"
            value="selected"
            disabled={ids.length === 0}
            checked={scope === "selected"}
            onChange={() => setScope("selected")}
          />{" "}
          Selected {ids.length}
        </label>
      </fieldset>
      {scope !== "selected" && (scope === "all" ? allCount : total) > EXPORT_ROW_LIMIT ? (
        <p className="mut">{"An export holds at most " + EXPORT_ROW_LIMIT.toLocaleString("en-GB") + " responses, newest first. Choose a date range to export the rest."}</p>
      ) : null}
      {scope === "selected" ? (
        <p className="mut">Only the ticked responses are exported.</p>
      ) : (
      <div className="stack frm-space">
        <Field label="From">
          <DateInput value={from} max={to || undefined} invalidMessage={range} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="To">
          <DateInput value={to} min={from || undefined} invalidMessage={range} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <Field label="Only with these tags">
          <input className="input" type="text" value={includeTags} onChange={(event) => setIncludeTags(event.target.value)} />
        </Field>
        <p className="mut">Separate tags with commas.</p>
        <Field label="Leave out these tags">
          <input className="input" type="text" value={excludeTags} onChange={(event) => setExcludeTags(event.target.value)} />
        </Field>
        <TogglePill label="Include saved drafts" checked={drafts} onChange={setDrafts} />
      </div>
      )}
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        {range === null ? (
          // A plain anchor, not a Next link: a link would fetch the file once to prefetch it and again to open it, running the export (and its audit entry) twice.
          <a className={buttonClasses({ variant: "primary" })} href={href}>
            Download Excel file
          </a>
        ) : (
          <Button variant="primary" disabled reason={range}>
            Download Excel file
          </Button>
        )}
      </div>
    </Dialog>
  );
}
