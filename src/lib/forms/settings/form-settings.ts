// Types and defaults for a form's settings (the Form.settings JSON). Key names and meanings follow Oakcloud. Each reader in
// this folder turns the stored JSON into one of these shapes, so no caller reads raw keys.

export const DEFAULT_BACKGROUND_OPACITY = 40;
export const DEFAULT_PANEL_OPACITY = 100;
export const DEFAULT_DRAFT_AUTO_DELETE_DAYS = 14;

export interface CompletionSettings {
  reviewStep: boolean;
  reviewTitle: string | null;
  reviewIntro: string | null;
  submitLabel: string | null;
  successTitle: string | null;
  successMessage: string | null;
  showPdfActions: boolean;
}

export interface NotificationSettings {
  completionRecipientEmails: string[];
  attachmentMode: "attachments" | "link_only";
  /** Staff mail is sent only when this is true. Imported forms never set it. */
  enabled: boolean;
}

export interface DraftSettings {
  enabled: boolean;
  autoDeleteDays: number;
}

export interface ResponseTableSettings {
  summaryFieldKeys: string[];
  columnOrder: string[];
  columnWidths: Record<string, number>;
}

export type I18nOptionTranslation = string | { label?: string; bodyHtml?: string };

export interface I18nFieldTranslation {
  label?: string;
  placeholder?: string;
  subtext?: string;
  helpText?: string;
  options?: I18nOptionTranslation[];
}

export interface I18nLocaleTranslation {
  form: { title?: string; description?: string };
  fields: Record<string, I18nFieldTranslation>;
  ui: Record<string, string>;
}

export interface I18nSettings {
  defaultLocale: string;
  /** Always holds the default locale first, then every other enabled and translated locale. */
  enabledLocales: string[];
  allowLocaleSwitch: boolean;
  translations: Record<string, I18nLocaleTranslation>;
}

export interface AppearanceSettings {
  backgroundImageUrl: string | null;
  /** 0 to 100. */
  backgroundImageOpacity: number;
  /** 0 to 100. */
  panelOpacity: number;
  /** Upper-case #RRGGBB, or null for the default. Never printed into CSS by a reader's caller. */
  headingColor: string | null;
}

export interface TemplateBinding {
  key: string;
  version: number;
  definitionHash: string | null;
  installedAt: string | null;
  lockedAt: string | null;
}

export interface AiParsingSettings {
  enabled: boolean;
  customContext: string | null;
}

export interface FileNamingSettings {
  pdfTemplate: string | null;
}

export interface FormSettings {
  acceptingResponses: boolean;
  closesAt: Date | null;
  /** The effective answer: Oakportal's own key first, then imported drafts.enabled, else true. */
  saveAndContinue: boolean;
  completion: CompletionSettings;
  notifications: NotificationSettings;
  drafts: DraftSettings;
  hideLogo: boolean;
  hideFooter: boolean;
  fileNaming: FileNamingSettings;
  responseTable: ResponseTableSettings;
  i18n: I18nSettings;
  appearance: AppearanceSettings;
  template: TemplateBinding | null;
  aiParsing: AiParsingSettings;
}
