import type { Ctx } from "@/lib/ctx/types";
import type { DeletedItem } from "./deleted-item";
import type { DeletedKind } from "./deleted-kinds";
import { loadDeletedCompanies } from "./load-deleted-companies";
import { loadDeletedContacts } from "./load-deleted-contacts";
import { loadDeletedForms } from "./load-deleted-forms";
import { loadDeletedGenerated } from "./load-deleted-generated";
import { loadDeletedPartials } from "./load-deleted-partials";
import { loadDeletedTemplates } from "./load-deleted-templates";
import { loadDeletedVault } from "./load-deleted-vault";

export const DELETED_LOADERS: Record<DeletedKind, (ctx: Ctx) => Promise<DeletedItem[]>> = {
  company: loadDeletedCompanies,
  contact: loadDeletedContacts,
  vault: loadDeletedVault,
  template: loadDeletedTemplates,
  partial: loadDeletedPartials,
  form: loadDeletedForms,
  generated: loadDeletedGenerated,
};
