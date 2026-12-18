// A folder's web address in one form, ending in "/", so that "is this inside that" is a test of whole folder names.
export function folderAddress(webUrl: string): string {
  let url = webUrl;
  try {
    url = decodeURIComponent(webUrl);
  } catch {
    // An address that cannot be decoded is compared as it is.
  }
  return url.replace(/\/+$/, "").toLowerCase() + "/";
}
