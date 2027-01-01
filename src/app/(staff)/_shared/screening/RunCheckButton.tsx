"use client";

import { useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import type { ScreeningCandidate } from "@/server/screening/subject-types";
import { ScreeningDialogForm } from "./ScreeningDialogForm";
import { startScreeningRunAction } from "./actions/start-screening-run-action";

export interface RunCheckButtonProps {
  target: { companyId: string } | { contactId: string };
  /** Whose page it is. */
  name: string;
  candidates: readonly ScreeningCandidate[];
  /** Sentroweb is set up. */
  isReady: boolean;
}

// "Run check": whom to search in Sentroweb, with what each search uses and how many credits that can cost.
export function RunCheckButton({ target, name, candidates, isReady }: RunCheckButtonProps) {
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const isOn = ({ key, isChosen, blocked }: ScreeningCandidate) => !blocked && (changed[key] ?? isChosen);
  const count = candidates.filter(isOn).length;
  const [[targetName, targetId]] = Object.entries(target) as [[string, string]];
  return (
    <ScreeningDialogForm
      label="Run check"
      heading="Run a Sentroweb check"
      about={name}
      reason={isReady ? undefined : "Add the Sentroweb sign-in in Setup, Connectors first"}
      saved="Check started"
      submit="Run check"
      note={"Uses up to " + count + (count === 1 ? " credit" : " credits")}
      action={startScreeningRunAction}
      shownKeys={["keys"]}
    >
      {(errors) => (
        <>
          <input type="hidden" name={targetName} value={targetId} />
          <fieldset className="fs" aria-label="Whom to check">
            <div className="list">
              {candidates.map((one) => (
                <label key={one.key} className="li wiz-pick">
                  <input type="checkbox" name="keys" value={one.key} checked={isOn(one)} disabled={one.blocked !== null} onChange={(event) => setChanged({ ...changed, [one.key]: event.target.checked })} />
                  <span className="a">
                    <b>{one.name}</b>
                    <span>{one.about}</span>
                  </span>
                </label>
              ))}
              <label className="li wiz-pick">
                <input type="checkbox" name="fuzzy" />
                <span className="a">
                  <b>Also find similar spellings</b>
                  <span>Gives more possible matches to look at.</span>
                </span>
              </label>
            </div>
            <FieldMessages name="keys" messages={errors.keys} />
          </fieldset>
          <p className="foot-note">Sentroweb also adds each name to its ongoing monitoring, as when you search there yourself.</p>
        </>
      )}
    </ScreeningDialogForm>
  );
}
