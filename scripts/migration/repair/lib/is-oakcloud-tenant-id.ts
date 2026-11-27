// An Oakcloud tenant id is a UUID, and an imported workspace's id equals it. Native Oakportal workspaces have cuid ids, so a
// native workspace can never be named by --confirm-workspace-id.
const TENANT_ID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isOakcloudTenantId(id: string): boolean {
  return TENANT_ID_SHAPE.test(id);
}
