// What the billing seed may do as the system: it runs the real billing services, so it needs their permissions.
const RESOURCES = ["billing", "catalog"];
const ACTIONS = ["read", "create", "update", "delete"];

export const SEED_BILLING_GRANTS: readonly string[] = RESOURCES.flatMap((resource) => ACTIONS.map((action) => resource + ":" + action));
