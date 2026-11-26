import type { SigningOrderChoice } from "./wizard-types";

// The signing order as the service takes it. Groups are sent as GROUPS and mapped by the service.
export function signingOrderInput(order: SigningOrderChoice): "PARALLEL" | "SEQUENTIAL" | "GROUPS" {
  if (order === "Sequential") return "SEQUENTIAL";
  if (order === "Groups") return "GROUPS";
  return "PARALLEL";
}
