// Plain words for codes whose automatic wording (see humanizeEnum) would read wrongly. Every other ALL_CAPS code is turned into
// words by codeLabel ("REGISTERED_OFFICE" becomes "Registered office"), so add a code here only to correct that.
// Single-word codes that are stored as text, not as a database enum (the share class), so they are not found automatically.
export const EXTRA_WORD_CODES: readonly string[] = ["ORDINARY", "PREFERENCE", "PREFERRED", "REDEEMABLE", "MANAGEMENT"];

export const CODE_LABELS: Record<string, string> = {
  BIZFILE: "BizFile",
  SHAREPOINT: "SharePoint",
  SCORE: "Score",
  SMTP: "SMTP",
  E_SIGNED_PACKAGE: "E-signed package",
  EMAIL_CHANNEL: "Email",
  PORTAL_MESSAGE_CHANNEL: "Portal message",
  SMS_CHANNEL: "SMS",
  SG_ECI: "ECI",
  SG_FORM_C: "Form C",
  SG_FORM_C_S: "Form C-S",
  SG_AR: "Annual return",
  SG_AGM: "AGM",
  SHARE_LINK: "manual link",
  MCP: "Agent (MCP)",
  IC_NUMBER: "ID number",
  ID_NUMBER: "ID number",
};
