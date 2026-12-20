// How an audit or signing event was reached, read from its metadata: signed in to Oakportal (and as which user, for events written
// since that was recorded), with a saved picture. Anything else (including events written before this change, which have no
// metadata) gives no flags.
export function signingAccess(metadata: unknown): { portal?: true; portalUserId?: string; savedSignature?: true; savedInitials?: true } {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return {};
  const record = metadata as Record<string, unknown>;
  const access: { portal?: true; portalUserId?: string; savedSignature?: true; savedInitials?: true } = {};
  if (record.access === "oakportal") {
    access.portal = true;
    if (typeof record.portalUserId === "string" && record.portalUserId !== "") access.portalUserId = record.portalUserId;
  }
  if (record.savedSignature === true) access.savedSignature = true;
  if (record.savedInitials === true) access.savedInitials = true;
  return access;
}
