"use client";

import { useState } from "react";
import { Card } from "@/components/ui";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface RespondentSettingsCardProps {
  formId: string;
  /** The questions that can name a person, in form order. A blocked one is shown but cannot be chosen: it holds ID numbers. */
  questions: { key: string; label: string; blocked?: boolean }[];
  /** The keys stored as the name questions. */
  chosen: string[];
  /** The last renaming stopped part way. */
  unfinished?: boolean;
}

// "Respondent name": the questions whose answers name each response (in the list, the record and the PDF). A tick list. The
// names are always joined in form order, so the order of ticking does not matter. Saving sends the ticked keys in form order.
export function RespondentSettingsCard({ formId, questions, chosen, unfinished = false }: RespondentSettingsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "respondent");
  const [picked, setPicked] = useState<string[]>(chosen);
  const choosable = questions.filter((question) => !question.blocked).map((question) => question.key);
  const ordered = choosable.filter((key) => picked.includes(key));
  const stored = choosable.filter((key) => chosen.includes(key));
  const dirty = unfinished || ordered.join("\n") !== stored.join("\n");
  const full = ordered.length >= 5;
  const toggle = (key: string, on: boolean) => setPicked((keys) => (on ? [...keys.filter((item) => item !== key), key] : keys.filter((item) => item !== key)));
  return (
    <div className="frm-space">
      <Card title="Respondent name" subtitle="The questions that name each response">
        <div className="stack">
          <p className="foot-note">Choose up to 5 questions that name each response. Responses already received are renamed too. Names they had before are replaced and do not come back.</p>
          {choosable.length === 0 ? <p className="foot-note">This form has no questions that can name a person yet.</p> : null}
          <div className="stack tight">
            {questions.map((question) => (
              <div key={question.key}>
                <label className="row-center check-row">
                  <input type="checkbox" checked={!question.blocked && picked.includes(question.key)} disabled={question.blocked || (full && !picked.includes(question.key))} onChange={(event) => toggle(question.key, event.target.checked)} />
                  <span>{question.label}</span>
                </label>
                {question.blocked ? <p className="foot-note check-note">Cannot be chosen: it counts as an ID number question, by its wording (such as NRIC, FIN or passport) or what it fills in. To name responses, add a separate name question without that wording.</p> : null}
              </div>
            ))}
          </div>
          <p className="foot-note">A name taken from a question you untick is removed. Where the chosen questions give no name, it comes from the questions mapped to a contact or company name; with none, the email address is shown.</p>
          {unfinished ? <p className="foot-note">Not every response was renamed. Save again to finish.</p> : null}
          <SettingsSaveRow
            pending={pending}
            dirty={dirty}
            error={error}
            onSave={() => save({ respondent: { nameFieldKeys: ordered } })}
            onReset={() => setPicked(chosen)}
          />
        </div>
      </Card>
    </div>
  );
}
