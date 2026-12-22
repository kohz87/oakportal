// The one-line audit sentence for a settings save. It names the groups changed, never their values: recipient addresses
// are not written to the audit. One group gets its own sentence; several groups, or a setting with no sentence of its own,
// read "Changed settings on <title>".
const GROUP_OF_KEY: Record<string, string> = {
  completion: "completion",
  notifications: "notifications",
  drafts: "drafts",
  saveAndContinue: "drafts",
  closesAt: "closes",
  acceptingResponses: "closes",
  hideLogo: "logo",
  hideFooter: "logo",
  fileNaming: "fileNaming",
  responseTable: "responseTable",
  respondent: "respondent",
};

export function describeSettingsChange(patch: Record<string, unknown>, title: string): string {
  const keys = Object.keys(patch).filter((key) => patch[key] !== undefined);
  const groups = new Set(keys.map((key) => GROUP_OF_KEY[key] ?? "other"));
  if (groups.size !== 1) return "Changed settings on " + title;
  const [group] = groups;
  if (group === "notifications") {
    const notifications = patch.notifications as Record<string, unknown>;
    const onlySwitch = keys.length === 1 && typeof notifications.staffEmailEnabled === "boolean";
    if (onlySwitch) return (notifications.staffEmailEnabled ? "Turned staff emails on for " : "Turned staff emails off for ") + title;
    return "Changed staff emails on " + title;
  }
  if (group === "completion") return "Changed the thank-you page on " + title;
  if (group === "drafts") return "Changed saved drafts on " + title;
  if (group === "closes") return "Changed when " + title + " closes";
  if (group === "logo") return "Changed the logo and footer on " + title;
  if (group === "fileNaming") return "Changed file names on " + title;
  if (group === "respondent") return "Changed the respondent name on " + title;
  if (group === "responseTable") return "Changed the responses list columns on " + title;
  return "Changed settings on " + title;
}
