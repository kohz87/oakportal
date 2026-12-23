import type { PillTone } from "@/components/ui";
import type { RunStatus } from "./wizard-types";

export interface ItemStatusView {
  label: string;
  tone: PillTone;
}

// The pill for one draft in the batch.
export function itemStatusView(status: RunStatus): ItemStatusView {
  switch (status) {
    case "GENERATING":
      return { label: "Generating", tone: "blue" };
    case "GENERATED":
      return { label: "Generated", tone: "green" };
    case "FAILED":
      return { label: "Failed", tone: "red" };
    default:
      return { label: "Waiting", tone: "grey" };
  }
}

