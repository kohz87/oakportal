// The tenant as Microsoft puts it in an id_token (iss and tid are the GUID), which sign-in compares with.
const TENANT_GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isTenantGuid(value: string): boolean {
  return TENANT_GUID.test(value);
}
