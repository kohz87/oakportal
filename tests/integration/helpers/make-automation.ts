import type { AutomationStatus, AutomationTrigger } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { uniqueSuffix } from "./unique-suffix";

// A made-up automation with no steps, owned by the given member. ENABLED ones have been on for an hour.
export function makeAutomation(input: { workspaceId: string; ownerId: string; trigger: AutomationTrigger; formId?: string; status?: AutomationStatus }) {
  const status = input.status ?? "ENABLED";
  return db.automation.create({
    data: {
      workspaceId: input.workspaceId,
      name: "ZZ UX TEST " + input.trigger + " " + uniqueSuffix(),
      trigger: input.trigger,
      formId: input.formId ?? null,
      conditions: {},
      status,
      ownerUserId: input.ownerId,
      createdById: input.ownerId,
      enabledAt: status === "ENABLED" ? new Date(Date.now() - 60 * 60 * 1000) : null,
    },
  });
}
