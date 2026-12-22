import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { FormSettingsCards } from "./FormSettingsCards";

vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: vi.fn(), pending: false, error: null }) }));
vi.mock("../../actions/set-field-validation-action", () => ({ setFieldValidationAction: vi.fn() }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }) }));

const props: SettingsTabProps = {
  formId: "ZZ-FORM-1",
  completion: { reviewStep: false, reviewTitle: null, reviewIntro: null, submitLabel: null, successTitle: null, successMessage: null, showPdfActions: true },
  staffEmailOn: false,
  recipients: [],
  attachmentMode: "attachments",
  saveAndContinue: true,
  autoDeleteDays: 14,
  acceptingResponses: true,
  closesAt: null,
  hideLogo: false,
  hideFooter: false,
  pdfTemplate: null,
  questionKeys: ["name"],
  fileNameQuestions: [{ key: "name", label: "Full name" }],
  answerable: [{ key: "name", label: "Full name" }],
  summaryKeys: [],
  unknownSummaryKeyCount: 0,
  uploadQuestions: [],
};

describe("FormSettingsCards", () => {
  it("renders the seven cards with their titles in order", () => {
    const titles = [...renderToStaticMarkup(<FormSettingsCards {...props} />).matchAll(/<h2>([^<]*)<\/h2>/g)].map((match) => match[1]);
    expect(titles).toEqual(["Thank-you page", "Staff emails", "Saved drafts", "Closing", "Logo and footer", "File names", "Responses list"]);
  });

  it("spaces its boxes and buttons as the Forms screens do", () => {
    expect(renderToStaticMarkup(<FormSettingsCards {...props} />)).toMatch(/^<div class="stack frm-space">/);
  });
});
