// The settings each stage type owns in its stored settings. The builder rewrites exactly these from the form, so clearing a
// field removes the setting instead of keeping the old value.
export const STAGE_SETTING_KEYS: Record<string, readonly string[]> = {
  FORM_REQUEST: ["formId"],
  DOCUMENT_REQUEST: ["items", "message"],
  APPROVAL: ["approverUserId", "approverRoleId"],
  CREATE_SERVICE: ["serviceVariantId"],
  WAIT_UNTIL: ["mode", "date", "offsetDays"],
  AGENT_STEP: ["instruction"],
};
