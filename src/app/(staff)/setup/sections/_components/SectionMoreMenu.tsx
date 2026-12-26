"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MoreMenu } from "@/components/ui";
import { MoveToBinDialog } from "../../bin/_components/MoveToBinDialog";

export interface SectionMoreMenuProps {
  sectionId: string;
  name: string;
  /** Where to go once it is in the recycle bin, on the section's own page. */
  afterBin?: string;
}

// The "…" menu of a section for people who may delete sections: in its row of the list, and on the page of one that is still a Word file.
export function SectionMoreMenu({ sectionId, name, afterBin }: SectionMoreMenuProps) {
  const router = useRouter();
  const [binning, setBinning] = useState(false);
  return (
    <>
      <MoreMenu label={"More actions for " + name}>
        {(close) => (
          <button
            type="button"
            onClick={() => {
              close();
              setBinning(true);
            }}
          >
            Move to recycle bin
          </button>
        )}
      </MoreMenu>
      {binning ? <MoveToBinDialog kind="section" items={[{ id: sectionId, name }]} onClose={() => setBinning(false)} onMoved={afterBin ? () => router.push(afterBin) : undefined} /> : null}
    </>
  );
}
