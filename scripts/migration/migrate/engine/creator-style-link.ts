// Links to a person that only record who did something (created, updated, uploaded, published...). A blank is harmless.
const CREATOR_FIELD = /^(created|updated|uploaded|published|added|linked|unlinked|decided|dateOverridden|valueOverridden|activationRequested)ById$/;

export function isCreatorStyleLink(field: string): boolean {
  return CREATOR_FIELD.test(field) || field === "actorUserId" || field === "userId";
}
