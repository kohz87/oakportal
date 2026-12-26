"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { namesInShort } from "@/lib/templates/clear/names-in-short";
import type { BinMoveCheck } from "@/server/templates/clear/read-bin-move";
import { useMovedToast } from "../_lib/use-moved-toast";
import { checkBinMoveAction } from "../actions/check-bin-move-action";
import { moveToBinAction } from "../actions/move-to-bin-action";
import { BinMoveStops } from "./BinMoveStops";

export interface MoveToBinDialogProps {
  kind: "template" | "section";
  items: readonly { id: string; name: string }[];
  onClose: () => void;
  /** Called once they are in the recycle bin, before the list is read again: to clear the ticks, or to leave the page of one that is gone. */
  onMoved?: () => void;
}

const OFFLINE = "Couldn't reach the server. Check your connection and try again.";

// The question before templates or sections go to the recycle bin: what still uses them, or what stops it, with links. For one row's menu and for ticked rows.
export function MoveToBinDialog({ kind, items, onClose, onMoved }: MoveToBinDialogProps) {
  const router = useRouter();
  const moved = useMovedToast();
  const [check, setCheck] = useState<BinMoveCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ids = items.map((one) => one.id).join(",");
  useEffect(() => {
    let live = true;
    const list = ids.split(",");
    checkBinMoveAction(kind === "template" ? { templateIds: list } : { sectionIds: list }).then(
      (result) => {
        if (!live) return;
        if (result.ok) setCheck(result.check);
        else setError(result.error);
      },
      () => live && setError(OFFLINE),
    );
    return () => {
      live = false;
    };
  }, [ids, kind]);
  const confirm = () =>
    start(async () => {
      setError(null);
      try {
        const list = ids.split(",");
        const result = await moveToBinAction(kind === "template" ? { templateIds: list } : { sectionIds: list });
        if (!result.ok) return setError(result.error);
        moved(result);
        onClose();
        onMoved?.();
        router.refresh();
      } catch (err) {
        unstable_rethrow(err);
        setError(OFFLINE);
      }
    });
  const stopped = check === null || check.stops.length > 0;
  return (
    <ConfirmDialog
      open
      title={"Move " + (items.length === 1 ? items[0]!.name : countNoun(items.length, kind)) + " to the recycle bin?"}
      confirmLabel="Move to recycle bin"
      danger
      confirmHidden={stopped}
      cancelLabel={stopped ? "Close" : "Cancel"}
      pending={pending}
      error={error}
      onConfirm={confirm}
      onCancel={onClose}
    >
      {items.length > 1 ? <p>{namesInShort(items.map((one) => one.name))}</p> : null}
      {check ? (
        <>
          <BinMoveStops stops={check.stops} />
          {check.stops.length === 0 ? (
            <>
              {check.notes.map((note) => (
                <p key={note} className="mut">
                  {note}
                </p>
              ))}
              <p className="mut">{kind === "template" ? "Documents already made stay as they are. " : ""}You can restore {items.length === 1 ? "it" : "them"} from the recycle bin for 30 days.</p>
            </>
          ) : null}
        </>
      ) : error ? null : (
        <p className="mut" role="status">
          Looking up what uses {items.length === 1 ? "it" : "them"}
        </p>
      )}
    </ConfirmDialog>
  );
}
