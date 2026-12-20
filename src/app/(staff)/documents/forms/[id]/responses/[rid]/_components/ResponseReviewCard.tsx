"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { REVIEW_STATUS_LABEL, REVIEW_STATUSES, type ReviewStatus } from "@/server/forms/responses/review-status";
import { reviewStatusTone } from "../../../../_lib/review-status-tone";
import { ResponseTagsDialog } from "../../../_components/ResponseTagsDialog";
import { TagPills } from "../../../_components/TagPills";
import { setResponseReviewAction, type ReviewActionState } from "../actions/set-response-review-action";

export interface ResponseReviewCardProps {
  formId: string;
  submissionId: string;
  status: ReviewStatus;
  /** "Set by <name> · <time>", "Set in Oakcloud", or null for New. Worked out on the server. */
  setByText: string | null;
  tags: readonly string[];
  canUpdate: boolean;
}

// The review state of one response: the four states as one control (a choice saves at once), who set it and when, an Undo that puts the
// previous state back, and the tags. A reader without the forms update permission sees the state and the tags only.
export function ResponseReviewCard({ formId, submissionId, status, setByText, tags, canUpdate }: ResponseReviewCardProps) {
  const [state, formAction, pending] = useActionState<ReviewActionState, FormData>(setResponseReviewAction, null);
  const [editingTags, setEditingTags] = useState(false);
  const shown = state && state.ok ? state.status : status;
  const previous = state && state.ok && state.previous !== state.status ? state.previous : null;
  function save(next: ReviewStatus) {
    const data = new FormData();
    data.set("formId", formId);
    data.set("submissionId", submissionId);
    data.set("status", next);
    startTransition(() => formAction(data));
  }
  return (
    <Card id="review" title="Review" subtitle={state && state.ok ? "Just now" : setByText}>
      <div className="stack">
        <p>
          <Pill tone={reviewStatusTone(shown)}>{REVIEW_STATUS_LABEL[shown]}</Pill>
        </p>
        {canUpdate ? (
          <>
            <SegmentedControl
              label="Review state"
              grid
              value={shown}
              onChange={(value) => {
                if (!pending && value !== shown) save(value as ReviewStatus);
              }}
              items={REVIEW_STATUSES.map((value) => ({ value, label: REVIEW_STATUS_LABEL[value] }))}
            />
            {previous ? (
              <div className="acts">
                <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => save(previous)}>
                  {"Undo (back to " + REVIEW_STATUS_LABEL[previous] + ")"}
                </Button>
              </div>
            ) : null}
            {state && !state.ok ? (
              <p role="alert" className="form-error">
                {state.error}
              </p>
            ) : null}
          </>
        ) : null}
        <TagPills tags={tags} max={20} />
        {canUpdate ? (
          <div className="acts">
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditingTags(true)}>
              {tags.length > 0 ? "Edit tags" : "Add tags"}
            </Button>
          </div>
        ) : null}
      </div>
      {canUpdate && editingTags ? (
        <ResponseTagsDialog formId={formId} submissionId={submissionId} tags={tags} open onClose={() => setEditingTags(false)} />
      ) : null}
    </Card>
  );
}
