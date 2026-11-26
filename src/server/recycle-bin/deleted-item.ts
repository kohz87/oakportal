import type { DeletedKind } from "./deleted-kinds";

// One record in the bin, as the loaders report it.
export interface DeletedItem {
  kind: DeletedKind;
  id: string;
  label: string;
  deletedAt: Date;
  deletedById: string | null;
  reason: string | null;
}
