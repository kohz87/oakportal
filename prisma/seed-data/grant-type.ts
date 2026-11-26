import type { PermissionAction } from "../../src/generated/prisma/client";
import type { PermissionResource } from "../../src/lib/permissions/resources";

export type Action = PermissionAction;
export type Grant = readonly [PermissionResource, readonly Action[]];
