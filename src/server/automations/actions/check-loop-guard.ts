import { AUTOMATION_ACTION_TYPES, AUTOMATION_TRIGGERS } from "../automation-kinds";
import { ACTION_PRODUCES, TRIGGER_SOURCES } from "./action-produces";

// Refuses to run when an action could create something a trigger listens for (the static half of the loop guard). Run at the start of every pass,
// so a bad edit stops the runner loudly instead of letting automations start each other.
export function checkLoopGuard(): void {
  for (const action of AUTOMATION_ACTION_TYPES) {
    for (const trigger of AUTOMATION_TRIGGERS) {
      const overlap = ACTION_PRODUCES[action].filter((kind) => TRIGGER_SOURCES[trigger].includes(kind));
      if (overlap.length > 0) throw new Error("Loop guard: " + action + " can create what " + trigger + " listens for (" + overlap.join(", ") + ").");
    }
  }
}
