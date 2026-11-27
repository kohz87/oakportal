// The cookie that says this browser session has already been counted as a viewer of one form.
export function formViewCookieName(publicId: string): string {
  return "oak_fv_" + publicId;
}
