"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { DraftDocuments } from "@/server/generation/drafts/load-draft-documents";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { loadDraftDocumentsAction } from "../actions/load-draft-documents-action";

const STATES = { edited: "Text edited", answered: "Answers saved", open: "No answers yet" } as const;
const FAILED = "The documents of this draft could not be loaded.";

// An unfinished batch opened in its row of the list: its companies, the documents of each and how far each is. Read when it is opened.
export function DraftBatchDetails({ draftId }: { draftId: string }) {
  const [draft, setDraft] = useState<DraftDocuments | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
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
  return (
    <div className="gen-batch">
      <p className="foot-note" role="status">
        {draft.started === 0 ? "None of its " + countNoun(draft.total, "document") + " has answers yet." : draft.started + " of " + countNoun(draft.total, "document") + (draft.started === 1 ? " has" : " have") + " saved work."}
      </p>
      <div className="gen-batch-companies">
        {draft.companies.map((company) => (
          <section key={company.id}>
            <b>{company.name ?? "No company chosen yet"}</b>
            <ul className="list">
              {company.documents.map((one) => (
                <li key={one.id} className="li">
                  <span>{one.name}</span>
                  {company.name === null ? null : <span className="mut">{STATES[one.state]}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {draft.more > 0 ? <p className="foot-note">{countNoun(draft.more, "more document") + ". Continue shows them all."}</p> : null}
    </div>
  );
}
