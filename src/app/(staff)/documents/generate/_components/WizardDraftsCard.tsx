"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink, Card, ListRow, useToast } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import { WIZARD_DRAFT_LIST_LIMIT } from "@/server/generation/drafts/wizard-draft-limit";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { fieldLabel } from "@/lib/labels/field-label";
import { draftValueText } from "../_lib/draft-value-text";
import { deleteWizardDraftAction } from "../actions/delete-wizard-draft-action";

export interface DraftListItem {
  id: string;
  title: string;
  step: number;
  templateCount: number;
  companyCount: number;
  values: { key: string; value: string }[];
  updatedAt: string;
}

export interface WizardDraftsCardProps {
  drafts: DraftListItem[];
  activeId: string | null;
  /** True when the person has an older draft than the ones listed. */
  hasOlder?: boolean;
  /** A draft was deleted here, so the page can stop saving into it. */
  onDeleted?: (id: string) => void;
}

// The person's saved drafts: resume one (it reopens at the step they left) or delete it. Values shown here have ID numbers masked.
export function WizardDraftsCard({ drafts, activeId, hasOlder = false, onDeleted }: WizardDraftsCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  if (drafts.length === 0) return null;
  async function remove(id: string) {
    setBusyId(id);
    const result = await deleteWizardDraftAction(id);
    setBusyId(null);
    if (!result.ok) {
      toast(actionFailureText(result) ?? result.error);
      return;
    }
    toast("Draft deleted");
    onDeleted?.(id);
    if (activeId === id) router.replace("/documents/generate", { scroll: false });
    router.refresh();
  }
  return (
    <Card title="Saved drafts" subtitle="Pick up a batch where you left it">
      <div className="list">
        {drafts.map((draft) => (
          <ListRow
            key={draft.id}
            boxed
            className="draft-row"
            title={draft.title}
            subtitle={
              "Step " + draft.step + " of 2 · " + draft.templateCount + (draft.templateCount === 1 ? " template" : " templates") +
              " · " + draft.companyCount + (draft.companyCount === 1 ? " company" : " companies") +
              (draft.values.length ? " · " + draft.values.map((item) => fieldLabel(item.key) + ": " + draftValueText(item.key, item.value)).join(", ") : "") +
              " · saved " + formatDateTime(new Date(draft.updatedAt))
            }
            right={
              <span className="acts">
                {draft.id === activeId ? null : (
                  <ButtonLink href={"/documents/generate?draft=" + draft.id} size="sm">
                    Resume
                  </ButtonLink>
                )}
                <Button size="sm" variant="danger" disabled={busyId === draft.id} onClick={() => remove(draft.id)}>
                  Delete
                </Button>
              </span>
            }
          />
        ))}
      </div>
      {hasOlder ? <p className="foot-note">Showing your newest {WIZARD_DRAFT_LIST_LIMIT} drafts. Delete one to see an older one.</p> : null}
    </Card>
  );
}
