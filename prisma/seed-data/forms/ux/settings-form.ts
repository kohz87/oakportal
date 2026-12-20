// "ZZ UX TEST Settings and signature": a signature field and a settings patch that sets every form setting key and every
// second-level key. The patch is parsed by formSettingsPatchSchema in the seed; the template binding is set beside it.
import type { UxForm } from "./ux-form-types";
import { SETTINGS_RESPONSES } from "./settings-form-responses";

export const SETTINGS_FORM: UxForm = {
  title: "ZZ UX TEST Settings and signature",
  description: "Made-up form for the signature field and every form setting key.",
  tags: ["ux-test"],
  settings: {
    acceptingResponses: true,
    completion: {
      reviewStep: true,
      reviewTitle: "Review your answers",
      reviewIntro: "Made-up review introduction.",
      submitLabel: "Send the form",
      successTitle: "Thank you",
      successMessage: "Made-up reference {reference}.",
      showPdfActions: false,
    },
    notifications: {
      completionRecipientEmails: ["staff.one@example.com", "staff.two@example.com"],
      attachmentMode: "link_only",
    },
    drafts: { enabled: true, autoDeleteDays: 21 },
    hideLogo: true,
    hideFooter: true,
    fileNaming: { pdfTemplate: "ux-test-{reference}" },
    responseTable: {
      summaryFieldKeys: ["signed_name"],
      columnOrder: ["__submitted", "__status", "signed_name"],
      columnWidths: { signed_name: 220 },
    },
    panelOpacity: 80,
    headingColor: "#1F3A5F",
  },
  // Keys no screen edits this round (the patch schema refuses them): stored as an import leaves them.
  rawSettings: {
    i18n: {
      defaultLocale: "en",
      enabledLocales: ["en", "zh"],
      allowLocaleSwitch: true,
      translations: {
        zh: {
          form: { title: "ZZ UX TEST settings (zh)", description: "Made-up Chinese description." },
          fields: { signed_name: { label: "Printed name (zh)" } },
          ui: { submit: "Send (zh)" },
        },
      },
    },
    backgroundImageUrl: "https://example.com/background.png",
    backgroundImageOpacity: 30,
    aiParsing: { enabled: false, customContext: "Made-up note." },
  },
  template: {
    key: "zz-ux-test",
    version: 1,
    definitionHash: "zz",
    installedAt: "2026-12-01T00:00:00.000Z",
    lockedAt: null,
  },
  fields: [
    { key: "signed_name", type: "SHORT_TEXT", inputType: "text", label: "Printed name", isRequired: true, validation: { maxLength: 120 } },
    {
      key: "agree_terms", type: "SINGLE_CHOICE", label: "I agree to the made-up terms", isRequired: true,
      options: [
        { value: "Yes", label: "Yes, I agree" },
        { value: "No", label: "No" },
      ],
    },
    { key: "notes", type: "LONG_TEXT", label: "Notes", layoutWidth: 100 },
    { key: "signature", type: "SIGNATURE", label: "Signature", isRequired: true, subtext: "Made-up subtext: sign inside the box." },
  ],
  responses: SETTINGS_RESPONSES,
};
