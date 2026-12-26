"use client";

import Link from "next/link";
import { useState } from "react";
import { MoreMenu } from "@/components/ui";
import { MoveToBinDialog } from "../../bin/_components/MoveToBinDialog";

export interface SectionMoreMenuProps {
  sectionId: string;
  name: string;
  editHref: string;
  /** Whether the person may move sections to the recycle bin. */
  canDelete: boolean;
}

// The "…" menu of a section in its list.
export function SectionMoreMenu({ sectionId, name, editHref, canDelete }: SectionMoreMenuProps) {
  const [binning, setBinning] = useState(false);
  return (
    <>
      <MoreMenu label={"More actions for " + name}>
        {(close) => (
          <>
            <Link href={editHref} onClick={close}>
              Edit
            </Link>
            {canDelete ? (
              <button
                type="button"
                onClick={() => {
                  close();
                  setBinning(true);
                }}
              >
                Move to recycle bin
              </button>
            ) : null}
          </>
        )}
      </MoreMenu>
      {binning ? <MoveToBinDialog kind="section" items={[{ id: sectionId, name }]} onClose={() => setBinning(false)} /> : null}
    </>
  );
}
