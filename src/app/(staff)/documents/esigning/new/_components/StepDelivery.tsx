"use client";

import { singaporeParts } from "@/lib/time/singapore-parts";
import { filingFolderText } from "../_lib/filing-folder-text";
import { AccessExpiryCard } from "./AccessExpiryCard";
import { CompletionCard } from "./CompletionCard";
import { DeliveryMethodCard } from "./DeliveryMethodCard";
import { RemindersCard } from "./RemindersCard";
import { WizardNav } from "./WizardNav";
import type { WizardControls } from "./wizard-controls";

// Step 4: how signers get the envelope, access and expiry, reminders, and completion options.
export function StepDelivery({ ctl }: { ctl: WizardControls }) {
  const { state, pickers } = ctl;
  const delivery = state.delivery;
  const change = (patch: Partial<typeof delivery>) => ctl.update({ delivery: { ...delivery, ...patch } });
  const folder = filingFolderText({ companyId: state.companyId, linkedFolders: pickers.linkedFolders, year: singaporeParts(new Date()).year });
  const withoutEmail = state.signers.filter((signer) => !signer.email).map((signer) => signer.name);
  return (
    <div className="row">
      <div className="grow esg-col">
        <DeliveryMethodCard delivery={delivery} signersWithoutEmail={withoutEmail} onChange={change} />
        <AccessExpiryCard delivery={delivery} onChange={change} />
        <RemindersCard delivery={delivery} onChange={change} />
      </div>
      <aside className="side-col wiz-side">
        <CompletionCard delivery={delivery} copyTo={state.copyTo} folder={folder} sharePointOn={pickers.sharePointOn} onChange={change} />
        <WizardNav
          onBack={() => ctl.goTo(3)}
          onNext={() => void ctl.nextFromDelivery()}
          nextLabel="Next: review"
          busy={ctl.busy !== null}
        />
      </aside>
    </div>
  );
}
