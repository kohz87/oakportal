import { avoidBlockedName } from "./avoid-blocked-name";
import { cutToLength } from "./cut-to-length";
import { MAX_SEGMENT_LENGTH } from "./sharepoint-constants";

// SharePoint names cannot hold these characters or end with a period (Oakcloud's getCompanyFolderName keeps the whole company name and only
// drops the terminal periods; here the characters SharePoint refuses become "-" as well).
// https://support.microsoft.com/en-us/office/restrictions-and-limitations-in-onedrive-and-sharepoint-64883a5d-228e-48f5-b3d2-eb39e07630fa
const REFUSED = /["*:<>?/\\|\u0000-\u001f\u007f]/g;
// Half of a two-part character (a lone surrogate) cannot be written into a web address at all.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

// A folder or file name SharePoint accepts, made from any text, at most maxLength characters. The fallback is used when nothing is left.
export function safeItemName(text: string, fallback: string, maxLength: number = MAX_SEGMENT_LENGTH): string {
  const spaced = text.replace(REFUSED, "-").replace(LONE_SURROGATE, "-").trim().replace(/\s+/g, " ");
  const kept = cutToLength(avoidBlockedName(spaced.replace(/^[. ]+/, "")), maxLength).replace(/[. ]+$/, "");
  return kept === "" ? fallback : kept;
}
