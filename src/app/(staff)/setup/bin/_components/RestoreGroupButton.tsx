"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { undoneText } from "@/lib/templates/gone/undone-text";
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
        toast(result.ok ? undoneText(result) : result.error);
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
