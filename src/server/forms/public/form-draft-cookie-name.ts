// The cookie that remembers, in this browser only, the draft a person's Continue and Back are carrying answers on.
export function formDraftCookieName(publicId: string): string {
  return "oak_fd_" + publicId;
}
