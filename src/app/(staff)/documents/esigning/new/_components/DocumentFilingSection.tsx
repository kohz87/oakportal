import { SectionLabel, TogglePill } from "@/components/ui";
import type { FilingDestinationInfo } from "../_lib/filing-destination";
import { FilingDestination } from "./FilingDestination";

export interface DocumentFilingSectionProps {
  /** SharePoint is switched on in the Microsoft 365 connector. */
  sharePointOn: boolean;
  destination: FilingDestinationInfo;
}

// The filing part of the completion card. The SharePoint switch is set for the whole workspace, so here it only shows whether it is on and, when it is not, why.
export function DocumentFilingSection({ sharePointOn, destination }: DocumentFilingSectionProps) {
  return (
    <div className="stack">
      <SectionLabel>Document filing</SectionLabel>
      <div className="tgl">
        <TogglePill
          label={<b>File signed copies in SharePoint</b>}
          description={
            sharePointOn
              ? "Automatically file completed envelopes. Set for the whole workspace in Setup › Connectors › Microsoft 365."
              : "Not available: SharePoint is switched off in Setup › Connectors › Microsoft 365."
          }
          checked={sharePointOn}
          disabled
        />
      </div>
      {sharePointOn ? <FilingDestination info={destination} /> : null}
      <p className="foot-note">A copy is always kept in the document vault.</p>
    </div>
  );
}
