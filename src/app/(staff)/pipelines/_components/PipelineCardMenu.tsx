"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";
import { archivePipelineAction } from "../actions/archive-pipeline-action";
import { duplicatePipelineAction } from "../actions/duplicate-pipeline-action";
import { PipelineActionButton } from "./PipelineActionButton";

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
          {canCreate ? <PipelineActionButton action={duplicatePipelineAction} pipelineId={id} label="Duplicate" /> : null}
          {canUpdate ? <PipelineActionButton action={archivePipelineAction} pipelineId={id} label="Archive" /> : null}
          <Link href="/pipelines?show=archived" onClick={close}>
            Show archived pipelines
          </Link>
        </>
      )}
    </MoreMenu>
  );
}
