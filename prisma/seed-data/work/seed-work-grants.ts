// What the work seed may do as the system: it runs the real services, so it needs the same permissions a person would.
const RESOURCES = ["calendar", "catalog", "deadlines", "pipelines", "rules", "services", "tasks"];
const ACTIONS = ["read", "create", "update", "delete", "approve"];

export const SEED_WORK_GRANTS: readonly string[] = RESOURCES.flatMap((resource) => ACTIONS.map((action) => resource + ":" + action));
