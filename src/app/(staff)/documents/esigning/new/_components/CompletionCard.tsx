"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import type { FilingDestinationInfo } from "../_lib/filing-destination";
import type { WizardCopyRecipient, WizardDelivery } from "../_lib/wizard-types";
import { DocumentFilingSection } from "./DocumentFilingSection";
import { EmailDeliverySection } from "./EmailDeliverySection";

export interface CompletionCardProps {
  delivery: WizardDelivery;
  copyTo: WizardCopyRecipient[];
  destination: FilingDestinationInfo;
  /** The sender has a usable address, so they are mailed a copy. */
  senderMailed: boolean;
  /** Download links are available for large files. */
  linksOn: boolean;
  /** Email is not set up here. */
  mailOff?: boolean;
  /** SharePoint is switched on in the Microsoft 365 connector. */
  sharePointOn: boolean;
  onChange: (patch: Partial<WizardDelivery>) => void;
  /** The list of people in CC, shown under the CC switch. */
  cc: ReactNode;
}

// What happens when everyone has signed: email delivery (signers, CC), then document filing (SharePoint, shown as it is: on or off for the whole workspace, not per envelope).
export function CompletionCard({ delivery, copyTo, destination, sharePointOn, senderMailed, linksOn, mailOff, onChange, cc }: CompletionCardProps) {
  return (
    <Card title="When everyone has signed" subtitle="Manage delivery and filing of completed documents.">
      <EmailDeliverySection delivery={delivery} copyCount={copyTo.length} senderMailed={senderMailed} linksOn={linksOn} mailOff={mailOff} onChange={onChange} cc={cc} />
      <hr className="esg-rule" />
      <DocumentFilingSection sharePointOn={sharePointOn} destination={destination} />
    </Card>
  );
}
