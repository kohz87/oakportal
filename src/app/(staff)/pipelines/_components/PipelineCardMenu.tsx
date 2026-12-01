"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";
import { ArchivePipelineButton } from "./ArchivePipelineButton";
import { DuplicatePipelineButton } from "./DuplicatePipelineButton";

export interface PipelineCardMenuProps {
  id: string;
  name: string;
  // Duplicate needs pipelines:create, Archive needs pipelines:update.
  canCreate: boolean;
  canUpdate: boolean;
}

// The card's "..." menu: open the pipeline's own page, duplicate it or archive it, or go to the archived pipelines.
export function PipelineCardMenu({ id, name, canCreate, canUpdate }: PipelineCardMenuProps) {
  return (
    <MoreMenu label={"More for " + name}>
      {(close) => (
        <>
          <Link href={"/pipelines/" + id} onClick={close}>
            Open
          </Link>
          {canCreate ? <DuplicatePipelineButton pipelineId={id} name={name} inMenu /> : null}
          {canUpdate ? <ArchivePipelineButton pipelineId={id} name={name} inMenu /> : null}
          <Link href="/pipelines?show=archived" onClick={close}>
            Show archived pipelines
          </Link>
        </>
      )}
    </MoreMenu>
  );
}
