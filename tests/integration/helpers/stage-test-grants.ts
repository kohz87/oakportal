import type { PermissionAction } from "@/generated/prisma/client";

const RESOURCES = ["pipelines", "tasks", "companies", "vault", "forms", "services", "catalog", "mcp"];
const ACTIONS: PermissionAction[] = ["READ", "CREATE", "UPDATE"];

// Read, create and update on everything the stage tests touch.
export const STAGE_TEST_GRANTS: [string, PermissionAction][] = RESOURCES.flatMap((resource) => ACTIONS.map((action) => [resource, action] as [string, PermissionAction]));
