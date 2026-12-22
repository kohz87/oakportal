"use client";

import { useState } from "react";
import { Card, FieldWarning } from "@/components/ui";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface ResponseColumnsCardProps {
  formId: string;
  answerable: SettingsTabProps["answerable"];
  summaryKeys: SettingsTabProps["summaryKeys"];
  unknownSummaryKeyCount: SettingsTabProps["unknownSummaryKeyCount"];
}

// "Responses list": which questions show as columns in the responses list. A list pick, so checkboxes. Saving replaces the
// whole list with the ticked questions, in form order; saved columns that match no question are not shown and are dropped then.
export function ResponseColumnsCard({ formId, answerable, summaryKeys, unknownSummaryKeyCount }: ResponseColumnsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "response-columns");
  const [picked, setPicked] = useState<string[]>(summaryKeys);
  const ordered = answerable.map((item) => item.key).filter((key) => picked.includes(key));
  const dirty = [...picked].sort().join("\n") !== [...summaryKeys].sort().join("\n");
  const toggle = (key: string, on: boolean) => setPicked((keys) => (on ? [...keys.filter((item) => item !== key), key] : keys.filter((item) => item !== key)));
  return (
    <Card title="Responses list" subtitle="The questions shown as columns in the list of responses">
      <div className="stack">
        <div className="row-center">
          <button type="button" className="chip" onClick={() => setPicked([])} disabled={picked.length === 0}>
            Select none
          </button>
        </div>
        {answerable.length === 0 ? <p className="foot-note">This form has no questions that take an answer yet.</p> : null}
        <div className="stack tight">
          {answerable.map((item) => (
            <label key={item.key} className="row-center check-row">
              <input type="checkbox" checked={picked.includes(item.key)} onChange={(event) => toggle(item.key, event.target.checked)} />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
        <p className="foot-note">Columns follow the order of the form.</p>
        {unknownSummaryKeyCount > 0 ? (
          <FieldWarning>Some saved columns match no question, so they are not listed. Saving this list drops them.</FieldWarning>
        ) : null}
        <SettingsSaveRow pending={pending} dirty={dirty} error={error} onSave={() => save({ responseTable: { summaryFieldKeys: ordered } })} onReset={() => setPicked(summaryKeys)} />
      </div>
    </Card>
  );
}
