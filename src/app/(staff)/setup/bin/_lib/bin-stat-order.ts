import { DELETED_KINDS, type DeletedKind } from "@/server/recycle-bin/deleted-kinds";

// The bin's stat tiles in the mockup's order (Generated documents, Vault documents, Templates, Partials after the
// people and companies), with the plural names it uses. Kinds the person cannot see are dropped by the page.
export const BIN_STAT_ORDER: readonly DeletedKind[] = ["company", "contact", "generated", "vault", "template", "partial", "form"];

export const BIN_STAT_LABEL: Record<DeletedKind, string> = {
  company: "Companies",
  contact: "Contacts",
  generated: "Generated documents",
  vault: "Vault documents",
  template: "Templates",
  partial: "Partials",
  form: "Forms",
};

// Guards against a kind being added to the bin without a place in the tiles.
export const BIN_STAT_KINDS_COMPLETE: boolean = DELETED_KINDS.every((kind) => BIN_STAT_ORDER.includes(kind));
