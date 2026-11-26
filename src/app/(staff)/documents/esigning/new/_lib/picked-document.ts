// A document chosen in a picker on step 1, before the server has added it.
export interface PickedDocument {
  source: "VAULT" | "GENERATED";
  id: string;
  name: string;
  companyId: string | null;
  companyName: string | null;
}
