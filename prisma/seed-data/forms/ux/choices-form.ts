// "ZZ UX TEST Choices": single, multiple and dropdown choices with every option key, nested options, a name check, and
// conditions on choice answers. Every condition compares a top-level option value, so publishing is never refused.
import type { UxForm } from "./ux-form-types";
import { CHOICES_RESPONSES } from "./choices-form-responses";

export const CHOICES_FORM: UxForm = {
  title: "ZZ UX TEST Choices",
  description: "Made-up form for the choice questions, their options, the name check and conditions on choice answers.",
  tags: ["ux-test"],
  settings: {
    drafts: { enabled: true, autoDeleteDays: 14 },
    notifications: { completionRecipientEmails: ["staff.one@example.com"], attachmentMode: "attachments" },
  },
  fields: [
    {
      key: "entity_type", type: "SINGLE_CHOICE", label: "Type of entity", subtext: "Made-up subtext for the choice.",
      helpText: "Made-up help for the choice.", isRequired: true, validation: { choiceInlineRight: true },
      options: [
        { value: "Company", label: "Company", bodyHtml: "<p>Made-up body for a company.</p>", defaultSelected: true },
        { value: "Partnership", label: "Partnership", tooltipText: "Made-up tooltip text." },
        { value: "Other", label: "Other", allowTextInput: true, textInputLabel: "Please describe", textInputPlaceholder: "Made-up description" },
        { value: "Trust", label: "Trust" },
      ],
    },
    {
      key: "services_wanted", type: "MULTIPLE_CHOICE", label: "Services wanted", helpText: "Made-up help for multiple choice.",
      validation: { minSelectedOptions: 2, choiceLayout: "chips" },
      options: [
        { value: "Accounting", label: "Accounting", defaultSelected: true },
        { value: "Tax", label: "Tax", requiredSelected: true },
        { value: "Company secretary", label: "Company secretary", bodyHtml: "<p>Made-up service body.</p>" },
        { value: "Payroll", label: "Payroll", condition: { fieldKey: "entity_type", operator: "equals", value: "Company" } },
      ],
    },
    {
      key: "country_pick", type: "DROPDOWN", label: "Country of residence", subtext: "Made-up subtext for the dropdown.", layoutWidth: 50,
      validation: { allowCustomOption: true },
      options: [
        { value: "Malaysia", label: "Malaysia" },
        { value: "Singapore", label: "Singapore" },
        { value: "Japan", label: "Japan" },
      ],
    },
    {
      key: "reason_pick", type: "DROPDOWN", label: "Reason for contact", subtext: "Made-up dropdown.", helpText: "Made-up dropdown help text.",
      layoutWidth: 50,
      options: [
        { value: "Enquiry", label: "Enquiry" },
        { value: "Complaint", label: "Complaint" },
      ],
    },
    {
      key: "follow_up", type: "MULTIPLE_CHOICE", label: "Follow-up wanted", subtext: "Made-up nested choices.", validation: { choiceLayout: "list" },
      options: [
        { value: "Call", label: "Call" },
        {
          value: "Visit", label: "Visit", childSelectionMode: "single",
          childOptions: [
            { value: "Morning", label: "Morning" },
            { value: "Afternoon", label: "Afternoon" },
          ],
        },
      ],
    },
    {
      key: "company_name", type: "COMPANY_NAME_CHECK", label: "Proposed company name", subtext: "Made-up subtext for the name check.",
      helpText: "Made-up help for the name check.", isRequired: true, validation: { nameCheckMode: "advisory" },
    },
    {
      key: "contact_pref", type: "SINGLE_CHOICE", label: "Contact preference", subtext: "Made-up subtext for the preference.", layoutWidth: 50,
      validation: { choiceLayout: "list" },
      options: [
        { value: "Email", label: "Email" },
        { value: "Phone", label: "Phone" },
      ],
    },
    {
      key: "details_when_other", type: "SHORT_TEXT", label: "Details for the other choice", helpText: "Made-up hover help.",
      condition: { fieldKey: "entity_type", operator: "equals", value: "Other" },
      validation: { tooltipEnabled: true, tooltipMode: "hover", tooltipInfoBackgroundColor: "#e0f2fe" },
    },
    {
      key: "company_detail", type: "SHORT_TEXT", label: "Company detail",
      condition: {
        logic: "or",
        rules: [
          { fieldKey: "entity_type", operator: "equals", value: "Company" },
          { fieldKey: "reason_pick", operator: "equals", value: "Complaint" },
        ],
      },
    },
  ],
  responses: CHOICES_RESPONSES,
};
