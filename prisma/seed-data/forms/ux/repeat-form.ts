// "ZZ UX TEST Repeat and uploads": a repeat section with per-row fields, dropdowns that read the section's rows, the
// shareholding and position lists, and two file uploads (one with the rules, one with the defaults).
import type { UxForm } from "./ux-form-types";
import { REPEAT_RESPONSES } from "./repeat-form-responses";

export const REPEAT_FORM: UxForm = {
  title: "ZZ UX TEST Repeat and uploads",
  description: "Made-up form for a repeat section, dropdowns that read its rows, the list fields and file uploads.",
  tags: ["ux-test"],
  settings: {
    drafts: { enabled: true, autoDeleteDays: 14 },
    notifications: { completionRecipientEmails: ["staff.one@example.com"], attachmentMode: "attachments" },
  },
  fields: [
    {
      key: "shareholders_start", type: "PAGE_BREAK", inputType: "repeat_start", label: "Shareholders",
      subtext: "Made-up: add one row per shareholder.",
      validation: {
        repeatMinItems: 1, repeatMaxItems: 4, repeatAddLabel: "Add shareholder", repeatItemLabel: "Shareholder",
        repeatTotalFieldKey: "share_pct", repeatTotalLabel: "Total share", repeatTotalSuffix: "%", repeatTotalTarget: 100,
        repeatCompactCards: true, repeatSummaryFieldKeys: ["share_name"],
      },
    },
    { key: "share_name", type: "SHORT_TEXT", inputType: "text", label: "Shareholder name", isRequired: true, validation: { maxLength: 80 } },
    { key: "share_pct", type: "SHORT_TEXT", inputType: "number", label: "Share percentage", layoutWidth: 50, validation: { min: 0, max: 100 } },
    {
      key: "share_kind", type: "SINGLE_CHOICE", label: "Shareholder type", layoutWidth: 50, validation: { choiceInlineRight: true },
      options: [
        { value: "Individual", label: "Individual" },
        { value: "Corporate", label: "Corporate" },
      ],
    },
    { key: "share_role", type: "SHORT_TEXT", label: "Role of shareholder" },
    { key: "share_id", type: "HIDDEN", label: "Shareholder id", hideLabel: true },
    { key: "shareholders_end", type: "PAGE_BREAK", inputType: "repeat_end", label: "End of shareholders" },
    {
      key: "sign_person", type: "DROPDOWN", label: "Person who signs", subtext: "Made-up subtext for the signer dropdown.", isRequired: true,
      validation: {
        optionsFromRepeatFieldKey: "share_name", optionsFromRepeatFieldIdKey: "share_id",
        optionsFromRepeatKindKey: "share_kind", optionsFromRepeatRoleKeys: ["share_role"],
      },
    },
    {
      key: "class_holdings", type: "SHORT_TEXT", inputType: "shareholding_list", label: "Shareholdings by class",
      helpText: "Made-up help for the shareholdings.", validation: { allowCustomOption: true },
      options: [
        { value: "ORDINARY", label: "ORDINARY" },
        { value: "PREFERENCE", label: "PREFERENCE" },
      ],
    },
    {
      key: "extra_positions", type: "SHORT_TEXT", inputType: "position_list", label: "Additional positions",
      options: [
        { value: "Director", label: "Director" },
        { value: "Secretary", label: "Secretary" },
      ],
    },
    {
      key: "upload_doc", type: "FILE_UPLOAD", label: "Supporting document", subtext: "Made-up subtext: PNG or PDF, up to 5 MB.",
      validation: {
        maxFileSizeMb: 5, allowedMimeTypes: ["image/png", "application/pdf"], allowMultipleFiles: true,
        uploadFileNameTemplate: "ux-supporting-document",
      },
    },
    { key: "upload_plain", type: "FILE_UPLOAD", label: "Plain upload", subtext: "Made-up subtext with the default rules." },
  ],
  responses: REPEAT_RESPONSES,
};
