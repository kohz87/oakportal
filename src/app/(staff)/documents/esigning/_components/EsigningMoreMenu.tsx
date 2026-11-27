"use client";

import { MoreMenu } from "@/components/ui";
import type { EnvelopeListParams } from "../_lib/read-envelope-list-params";
import { EsigningSavedViews } from "./EsigningSavedViews";

export interface EsigningMoreMenuProps {
  params: EnvelopeListParams;
  storageKey: string;
}

// The list toolbar's single "…": the saved views (named tab, search and table or cards choices) open from here.
export function EsigningMoreMenu({ params, storageKey }: EsigningMoreMenuProps) {
  return (
    <MoreMenu label="More actions for envelopes">{() => (
      <div className="esg-views-body">
        <EsigningSavedViews params={params} storageKey={storageKey} />
      </div>
    )}</MoreMenu>
  );
}
