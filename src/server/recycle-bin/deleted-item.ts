import type { DeletedKind } from "./deleted-kinds";

// One record in the bin, as the loaders report it.
export interface DeletedItem {
  kind: DeletedKind;
  id: string;
  label: string;
  /** Extra words that tell same-named records apart. */
  detail?: string | null;
  deletedAt: Date;
  deletedById: string | null;
  reason: string | null;
  /** A Word template its Oakportal version replaced: it stays in the bin until a person deletes it. */
  replacedWord?: boolean;
}
