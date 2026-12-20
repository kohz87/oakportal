// "ZZ UX TEST Info and text": info blocks of every input type, the text fields with help text and tooltips, the widths, the
// page breaks, the stop block and the conditions. Made-up content only.
import type { UxForm } from "./ux-form-types";
import { INFO_RESPONSES } from "./info-form-responses";

export const INFO_FORM: UxForm = {
  title: "ZZ UX TEST Info and text",
  description: "Made-up form for the info blocks, text fields, widths, page breaks and conditions.",
  tags: ["ux-test"],
  settings: {
    drafts: { enabled: true, autoDeleteDays: 14 },
    notifications: { completionRecipientEmails: ["staff.one@example.com"], attachmentMode: "attachments" },
  },
  fields: [
    { key: "intro_heading", type: "PARAGRAPH", inputType: "info_heading_1", label: "Welcome to the test form", subtext: "Made-up heading one block." },
    {
      key: "info_text_inline", type: "PARAGRAPH", inputType: "info_text", label: "Inline card", subtext: "Made-up inline card text.",
      validation: { infoInlineCard: true, infoBackgroundColor: "#f1f5f9", infoPaddingLeftPx: 12, infoPaddingRightPx: 12, infoShowInPdf: true },
    },
    { key: "info_text_bare", type: "PARAGRAPH", inputType: "info_text", subtext: "Made-up bare text block.", validation: { infoBareStyle: true } },
    {
      key: "carry_on", type: "SINGLE_CHOICE", label: "Do you want to carry on?", isRequired: true,
      options: [{ value: "Yes", label: "Yes" }, { value: "No", label: "No" }],
    },
    {
      key: "info_stop", type: "PARAGRAPH", inputType: "info_text", label: "Stop here", subtext: "Made-up stop block, shown only after No.",
      validation: { infoStopsProgress: true }, condition: { fieldKey: "carry_on", operator: "equals", value: "No" },
    },
    { key: "info_heading_2", type: "PARAGRAPH", inputType: "info_heading_2", label: "Section two", subtext: "Made-up heading two description." },
    { key: "info_heading_3", type: "PARAGRAPH", inputType: "info_heading_3", label: "Sub section three" },
    {
      key: "info_faq", type: "PARAGRAPH", inputType: "info_faq", label: "Frequently asked questions",
      options: [
        { label: "What is this form for?", bodyHtml: "<p>Made-up answer one.</p>" },
        { label: "Who reads the answers?", bodyHtml: "<p>Made-up answer two.</p>" },
      ],
      validation: { faqDefaultState: "first_expanded", faqSearchEnabled: true, faqMainToggleEnabled: true, faqMainDefaultExpanded: false },
    },
    { key: "info_image_block", type: "PARAGRAPH", inputType: "info_image", subtext: "Made-up picture caption.", placeholder: "https://example.com/" },
    { key: "info_url_block", type: "PARAGRAPH", inputType: "info_url", subtext: "Made-up link text.", placeholder: "https://example.com/" },
    { key: "plain_paragraph", type: "PARAGRAPH", label: "Plain paragraph", subtext: "Made-up paragraph with no input type." },
    { key: "html_block", type: "HTML", label: "HTML block", subtext: "<p>Made-up <strong>HTML</strong> block.</p>" },
    { key: "page_two", type: "PAGE_BREAK", label: "Page two" },
    { key: "divider_block", type: "PAGE_BREAK", inputType: "block_divider", label: "Divider" },
    {
      key: "full_name", type: "SHORT_TEXT", inputType: "text", label: "Full name", isRequired: true, layoutWidth: 50,
      helpText: "Made-up hover help for the name.",
      validation: { maxLength: 80, minLength: 2, tooltipEnabled: true, tooltipMode: "hover", tooltipInfoBackgroundColor: "#e0f2fe" },
    },
    {
      key: "contact_email", type: "SHORT_TEXT", inputType: "email", label: "Contact email", subtext: "Made-up subtext for the email.",
      helpText: "Made-up inline help for the email.", layoutWidth: 50,
      validation: { tooltipEnabled: true, tooltipMode: "inline", tooltipInfoBackgroundColor: "#e0f2fe", tooltipInfoPaddingTopPx: 6, tooltipInfoPaddingLeftPx: 8 },
    },
    { key: "visits_count", type: "SHORT_TEXT", inputType: "number", label: "Number of visits", layoutWidth: 33, validation: { min: 0, max: 50 } },
    { key: "field_25", type: "SHORT_TEXT", label: "Quarter width", layoutWidth: 25 },
    { key: "field_66", type: "SHORT_TEXT", label: "Two thirds width", layoutWidth: 66, validation: { layoutBreakBefore: true } },
    { key: "field_75", type: "SHORT_TEXT", label: "Three quarters width", layoutWidth: 75 },
    { key: "long_notes", type: "LONG_TEXT", label: "Longer notes", subtext: "Made-up subtext for a long text field.", layoutWidth: 100, validation: { maxLength: 500 } },
    { key: "hidden_source", type: "HIDDEN", label: "Source tag", hideLabel: true, validation: { defaultValue: "ux-test" } },
    { key: "conditional_note", type: "SHORT_TEXT", label: "Note when visits are three", condition: { fieldKey: "visits_count", operator: "equals", value: "3" } },
    {
      key: "group_note", type: "SHORT_TEXT", label: "Note for the group rule",
      condition: {
        logic: "or",
        rules: [
          { fieldKey: "full_name", operator: "not_empty" },
          { fieldKey: "contact_email", operator: "equals", value: "test.person.one@example.com" },
        ],
      },
    },
    { key: "page_three", type: "PAGE_BREAK", label: "Page three" },
    { key: "last_question", type: "SHORT_TEXT", label: "Last question" },
  ],
  responses: INFO_RESPONSES,
};
