// The short-lived cookie that carries a "saved" message across a redirect. A save that sends the person to another page
// (Create company, Edit contact) sets a short code on the server; the page that opens turns it into the fixed text below, shows it
// as a toast and clears it. Only codes from this list are ever shown, so the cookie can never carry free text.
export const FLASH_COOKIE = "op_flash";
export const FLASH_SECONDS = 60;

export const FLASH_TEXT = {
  "company-created": "Company created",
  "company-saved": "Company saved",
  "contact-created": "Contact added",
  "contact-created-unlinked": "Contact added. The form submission is not linked to it.",
  "contact-saved": "Contact saved",
  "agreement-created": "Agreement created",
  "prospect-added": "Added as a prospect",
  "rule-created": "Rule created",
  "version-restored": "Version restored",
  "document-deleted": "Document deleted. An administrator can restore it from the recycle bin.",
} as const;

export type FlashCode = keyof typeof FLASH_TEXT;
