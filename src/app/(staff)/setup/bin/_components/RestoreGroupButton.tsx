"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { recordsText } from "@/lib/templates/clear/records-text";
import { undoBinGroupAction } from "../actions/undo-bin-group-action";

// Brings back everything of one group that is still in the recycle bin.
export function RestoreGroupButton({ groupId, what }: { groupId: string; what: string }) {
  const { toast } = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const restore = () =>
    start(async () => {
      try {
        const result = await undoBinGroupAction(groupId);
        toast(result.ok ? "Restored " + recordsText(result.templates, result.sections) : result.error);
        router.refresh();
      } catch (err) {
        unstable_rethrow(err);
        toast("Couldn't reach the server. Try again.");
      }
    });
  return (
    <Button size="sm" disabled={pending} onClick={restore} aria-label={"Restore all: " + what}>
      {pending ? "Restoring…" : "Restore all"}
    </Button>
  );
}
