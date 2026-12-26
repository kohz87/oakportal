"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useToast } from "@/components/ui";
import { recordsText } from "@/lib/templates/clear/records-text";
import { undoneText } from "@/lib/templates/gone/undone-text";
import type { MovedToBin } from "@/server/templates/clear/write-bin-group";
import { undoBinGroupAction } from "../actions/undo-bin-group-action";

// Says what went to the recycle bin, with Undo. The toast goes on over the next page.
export function useMovedToast(): (moved: MovedToBin) => void {
  const { toast } = useToast();
  const router = useRouter();
  const undo = async (groupId: string) => {
    try {
      const result = await undoBinGroupAction(groupId);
      toast(result.ok ? undoneText(result) : result.error);
      if (result.ok) router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      toast("Couldn't reach the server. Restore them in Setup › Recycle bin.");
    }
  };
  return (moved) => toast("Moved " + recordsText(moved.templates, moved.sections) + " to the recycle bin", { key: "moved-to-bin", action: { label: "Undo", onClick: () => void undo(moved.groupId) } });
}
