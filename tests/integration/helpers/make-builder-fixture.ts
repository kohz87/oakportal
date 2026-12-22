import type { PermissionAction } from "@/generated/prisma/client";
import { addAiConnector } from "./add-ai-connector";
import { makeResponseFixture } from "./make-response-fixture";

// The grants a person needs to build, turn on and run automations for a form (all of them unless given).
export const AUTOMATION_GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "UPDATE"],
  ["automations", "READ"],
  ["automations", "UPDATE"],
  ["automations", "APPROVE"],
  ["automations", "DELETE"],
];

// A workspace with a made-up form and one member (see makeResponseFixture), plus an enabled AI connector unless withConnector is false.
export async function makeBuilderFixture(label: string, grants: [string, PermissionAction][] = AUTOMATION_GRANTS, withConnector = true) {
  const fx = await makeResponseFixture(label, grants);
  if (withConnector) await addAiConnector(fx.workspaceId);
  return fx;
}
