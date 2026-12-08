import { ValidationError } from "@/lib/errors";
import { isTenantGuid } from "./is-tenant-guid";

// Sign-in compares the tenant in Microsoft's token (a GUID) with the saved one, so a tenant given as a domain name cannot be used with it.
// Checked when the settings are saved with sign-in on, not in the shared settings schema: mail and calendar read the same settings and
// must keep working on a connector saved with a domain name. Throws a field error on the tenant.
export function assertSignInTenant(tenantId: string): void {
  if (isTenantGuid(tenantId)) return;
  throw new ValidationError("Some fields are invalid", {
    tenantId: ["Sign-in needs the tenant ID as a GUID (like 00000000-0000-0000-0000-000000000000), not a domain name."],
  });
}
