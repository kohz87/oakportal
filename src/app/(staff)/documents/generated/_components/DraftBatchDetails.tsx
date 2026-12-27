"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { DraftDocuments } from "@/server/generation/drafts/load-draft-documents";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { StateMark } from "../../generate/_components/StateMark";
import { overviewText } from "../../generate/_lib/overview-text";
import { loadDraftDocumentsAction } from "../actions/load-draft-documents-action";
import { useDraftStates } from "../_lib/use-draft-states";

const FAILED = "The documents of this draft could not be loaded.";

// An unfinished batch opened in its row of the list: its companies, the documents of each and how each stands, in the words of step 3. Read when it is opened.
export function DraftBatchDetails({ draftId }: { draftId: string }) {
  const [draft, setDraft] = useState<DraftDocuments | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const chosen = draft?.companies.filter(({ name }) => name !== null) ?? [];
  const stateOf = useDraftStates(draftId, chosen.map(({ id }) => id));
  useEffect(() => {
    let isCurrent = true;
    loadDraftDocumentsAction(draftId)
      .then((result) => {
        if (!isCurrent) return;
        if (result.ok) setDraft(result.draft);
        else setProblem(actionFailureText(result) ?? result.error);
      })
      .catch(() => {
        if (isCurrent) setProblem(FAILED);
      });
    return () => {
      isCurrent = false;
    };
  }, [draftId, tries]);

  if (problem) {
    return (
      <div className="gen-batch">
        <p className="form-error" role="alert">
          {problem}
        </p>
        <Button
          size="sm"
          onClick={() => {
            setProblem(null);
            setTries(tries + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (!draft) {
    return (
      <p className="foot-note" role="status">
        Loading the documents…
      </p>
    );
  }
  const states = chosen.flatMap((company) => company.documents.flatMap((one) => stateOf(company.id, one.id) ?? []));
  return (
    <div className="gen-batch">
      <p className="foot-note" role="status">
        {draft.more > 0 || states.length === 0 ? countNoun(draft.total, "document") : overviewText(states)}.
      </p>
      <div className="gen-batch-companies">
        {draft.companies.map((company) => (
          <section key={company.id}>
            <b>{company.name ?? "No company chosen yet"}</b>
            <ul className="list">
              {company.documents.map((one) => {
                const state = company.name === null ? null : stateOf(company.id, one.id);
                return (
                  <li key={one.id} className="li">
                    <span>{one.name}</span>
                    {state ? <StateMark state={state} /> : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {draft.more > 0 ? <p className="foot-note">{countNoun(draft.more, "more document") + ". Continue shows them all."}</p> : null}
    </div>
  );
}
