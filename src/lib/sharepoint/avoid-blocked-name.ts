// Names SharePoint and OneDrive refuse, whatever else they hold: CON, PRN, AUX, NUL, COM0 to COM9 and LPT0 to LPT9 (alone or before an extension),
// desktop.ini, any name with _vti_ in it, and any name starting ~$. (".lock" is also on the list, but a leading period is always dropped before this.)
// The name is changed as little as possible: a "-" is added, or the character that makes it blocked is replaced.
// https://support.microsoft.com/en-us/office/restrictions-and-limitations-in-onedrive-and-sharepoint-64883a5d-228e-48f5-b3d2-eb39e07630fa
const BLOCKED_STEM = /^(?:con|prn|aux|nul|com\d|lpt\d)$/i;

export function avoidBlockedName(name: string): string {
  let out = name.replace(/_vti_/gi, "_vti-");
  if (out.startsWith("~$")) out = "~-" + out.slice(2);
  const stem = out.split(".")[0]!.trim();
  if (BLOCKED_STEM.test(stem) || out.toLowerCase() === "desktop.ini") out += "-";
  return out;
}
