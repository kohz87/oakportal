"use client";

import { useTransition } from "react";
import { useToast, type SelectOption } from "@/components/ui";
import { ValueMenu } from "@/components/ui/ValueMenu";
import { assignCompanyOwnerAction } from "../actions/assign-company-owner-action";
import { ownerToastText } from "./owner-toast-text";

export interface OwnerFactProps {
  companyId: string;
  ownerUserId: string | null;
  ownerName: string | null;
  /** Unassigned plus every workspace member; the value is the user id, or empty for unassigned. */
  ownerOptions: readonly SelectOption[];
  /** false when the person may not change the owner: the name is shown as plain text. */
  canChange: boolean;
}

// The Relationship owner fact. Picking an owner saves at once (no confirmation); a toast says what changed.
export function OwnerFact({ companyId, ownerUserId, ownerName, ownerOptions, canChange }: OwnerFactProps) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const options = ownerOptions.map((option) => (typeof option === "string" ? { value: option, label: option } : option));
  const value = ownerName ?? "Unassigned";
  if (!canChange) return <b>{value}</b>;

  function pick(next: string) {
    // The button stays enabled (so focus is not lost when the menu closes); a pick while one is saving is ignored.
    if (pending) return;
    const said = ownerToastText(next, options.find((option) => option.value === next)?.label ?? "", ownerUserId);
    if (said === null) return;
    const formData = new FormData();
    formData.set("companyId", companyId);
    formData.set("owner", next);
    startTransition(async () => {
      const result = await assignCompanyOwnerAction(null, formData);
      if (!result.ok) {
        toast(result.error);
        return;
      }
      toast(said);
    });
  }

  return (
    <ValueMenu
      label="Change relationship owner"
      value={value}
      items={options.map((option) => ({ value: option.value, label: option.label, current: option.value === (ownerUserId ?? "") }))}
      onPick={pick}
    />
  );
}
