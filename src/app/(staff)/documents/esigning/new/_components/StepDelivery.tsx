"use client";

import { singaporeParts } from "@/lib/time/singapore-parts";
import { filingFolderText } from "../_lib/filing-folder-text";
import { AccessExpiryCard } from "./AccessExpiryCard";
import { CompletionCard } from "./CompletionCard";
import { DocumentCopiesCard } from "./DocumentCopiesCard";
import { DeliveryMethodCard } from "./DeliveryMethodCard";
import { RemindersCard } from "./RemindersCard";
import type { WizardControls } from "./wizard-controls";

// Step 4: how signers get the envelope, access and expiry, reminders, who gets each document, and completion options. The CC list is edited on step 2.
export function StepDelivery({ ctl }: { ctl: WizardControls }) {
  const { state, pickers } = ctl;
  const delivery = state.delivery;
  const change = (patch: Partial<typeof delivery>) => ctl.update({ delivery: { ...delivery, ...patch } });
  const folder = filingFolderText({ companyId: state.companyId, linkedFolders: pickers.linkedFolders, year: singaporeParts(new Date()).year });
  return (
    <div className="row">
      <div className="grow esg-col">
        <DeliveryMethodCard delivery={delivery} signers={state.signers} copyCount={state.copyTo.length} senderMailed={pickers.senderMailed} onChange={change} />
        <AccessExpiryCard delivery={delivery} onChange={change} />
        <RemindersCard delivery={delivery} onChange={change} />
        <DocumentCopiesCard documents={state.documents} busy={ctl.busy !== null} onVisibility={(documentId, visibility) => void ctl.setVisibility(documentId, visibility)} />
      </div>
      <aside className="side-col wiz-side">
        <CompletionCard delivery={delivery} copyTo={state.copyTo} folder={folder} sharePointOn={pickers.sharePointOn} onChange={change} />
      </aside>
    </div>
  );
}
