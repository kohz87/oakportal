import { companyOfficerApplier } from "./company-officer-applier";
import { contactMergeApplier } from "./contact-merge-applier";
import { deadlineFiledApplier } from "./deadline-filed-applier";
import { taskOwnerApplier } from "./task-owner-applier";
import { taskStatusApplier } from "./task-status-applier";
import { communicationApplier } from "./communication-applier";
import { companyAddressApplier } from "./company-address-applier";
import { companyProfileApplier } from "./company-profile-applier";
import { contactIdNumberApplier } from "./contact-id-number-applier";
import { contactApplier } from "./contact-applier";
import { documentRequestApplier } from "./document-request-applier";
import { taskApplier } from "./task-applier";
import { vaultFinancialApplier } from "./vault-financial-applier";
import { billingChangeApplier } from "./billing-change-applier";
import { memberChangeApplier } from "./member-change-applier";
import { recordDeleteApplier } from "./record-delete-applier";
import { startBackupApplier } from "./start-backup-applier";
import { workspaceSettingApplier } from "./workspace-setting-applier";
import { newCompanyApplier } from "./new-company-applier";
import { addServiceApplier } from "./add-service-applier";
import { sendEnvelopeApplier } from "./send-envelope-applier";
import { newContactApplier } from "./new-contact-applier";
import type { IntakeApplier } from "./intake-applier";

// Every applier that can write an accepted change. A resource or field without one is refused.
export const INTAKE_APPLIERS: readonly IntakeApplier[] = [
  companyProfileApplier,
  companyAddressApplier,
  contactIdNumberApplier,
  contactApplier,
  communicationApplier,
  taskApplier,
  documentRequestApplier,
  vaultFinancialApplier,
  taskStatusApplier,
  taskOwnerApplier,
  deadlineFiledApplier,
  companyOfficerApplier,
  contactMergeApplier,
  billingChangeApplier,
  recordDeleteApplier,
  workspaceSettingApplier,
  startBackupApplier,
  memberChangeApplier,
  newCompanyApplier,
  newContactApplier,
  addServiceApplier,
  sendEnvelopeApplier,
];
