"use client";

import { singaporeParts } from "@/lib/time/singapore-parts";
import { filingDestination } from "../_lib/filing-destination";
import { AccessExpiryCard } from "./AccessExpiryCard";
import { CcRecipients } from "./CcRecipients";
import { CompletionCard } from "./CompletionCard";
import { DocumentCopiesCard } from "./DocumentCopiesCard";
import { DeliveryMethodCard } from "./DeliveryMethodCard";
import { RemindersCard } from "./RemindersCard";
import type { WizardControls } from "./wizard-controls";

// Step 4: how signers get the envelope, access and expiry, reminders, who gets each document, and completion options with the CC list.
export function StepDelivery({ ctl }: { ctl: WizardControls }) {
  const { state, pickers } = ctl;
  const delivery = state.delivery;
  const change = (patch: Partial<typeof delivery>) => ctl.update({ delivery: { ...delivery, ...patch } });
  const destination = filingDestination({ companyId: state.companyId, companyName: state.companyName, linkedFolders: pickers.linkedFolders, year: singaporeParts(new Date()).year });
  return (
    <div className="row">
      <div className="grow esg-col">
        <DeliveryMethodCard delivery={delivery} signers={state.signers} copyCount={state.copyTo.length} senderMailed={pickers.senderMailed} mailOff={pickers.mailOff} onChange={change} />
        <AccessExpiryCard delivery={delivery} mailOff={pickers.mailOff} onChange={change} />
        <RemindersCard delivery={delivery} mailOff={pickers.mailOff} onChange={change} />
        <DocumentCopiesCard documents={state.documents} busy={ctl.busy !== null} onVisibility={(documentId, visibility) => void ctl.setVisibility(documentId, visibility)} />
      </div>
      {/* Not sticky: the CC list can be longer than the screen. */}
      <aside className="side-col wiz-side esg-col-still">
        <CompletionCard
          delivery={delivery}
          copyTo={state.copyTo}
          destination={destination}
          sharePointOn={pickers.sharePointOn}
          senderMailed={pickers.senderMailed}
          linksOn={pickers.linksOn}
          mailOff={pickers.mailOff}
          onChange={change}
          cc={
            <CcRecipients
              copyTo={state.copyTo}
              alwaysCc={ctl.alwaysCc}
              canSetAlwaysCc={pickers.canSetAlwaysCc}
              copiesOn={delivery.copyCcOnCompletion}
              onChange={(copyTo) => ctl.update({ copyTo })}
            />
          }
        />
      </aside>
    </div>
  );
}
