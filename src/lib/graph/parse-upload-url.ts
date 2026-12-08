import { GraphError } from "./graph-error";

// An upload-session address is on a SharePoint or OneDrive host, not Graph, and is called WITHOUT a token. It must be https, a name (not an IP,
// not localhost) and carry no credentials; anything else is refused before a request is made.
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession
export function parseUploadUrl(uploadUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(uploadUrl);
  } catch {
    throw new GraphError(400, "Refused: not a valid upload address.");
  }
  const isName = /[a-z]/i.test(parsed.hostname) && !parsed.hostname.includes(":") && parsed.hostname !== "localhost";
  if (parsed.protocol !== "https:" || parsed.username !== "" || parsed.password !== "" || !isName) {
    throw new GraphError(400, "Refused: the upload address is not an https address.");
  }
  return parsed;
}
