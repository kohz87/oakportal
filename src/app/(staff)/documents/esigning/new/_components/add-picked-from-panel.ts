import type { PickerDocument } from "../_lib/picker-types";
import type { WizardControls } from "./wizard-controls";

// Adds a document chosen in the panel. Its company is kept on the envelope unchanged.
export async function addPickedFromPanel(
  ctl: WizardControls,
  row: PickerDocument,
  source: "VAULT" | "GENERATED",
): Promise<boolean> {
  return ctl.addPicked({ source, id: row.id, name: row.name, companyId: row.companyId, companyName: row.companyName });
}
