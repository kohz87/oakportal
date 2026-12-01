import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";

// The companies of an agreement as the items of a "repeat.agreementEntities" section: name and UEN from the agreement, and the company's
// type and registered address from its record (blank when it has none).
export async function agreementEntityItems(ctx: Ctx, agreement: OakDocAgreement): Promise<OakDocItem[]> {
  const ids = agreement.entities.map((entity) => entity.id);
  const db = getScopedDb(ctx);
  const [companies, addresses] = ids.length
    ? await Promise.all([
        db.company.findMany({ where: { id: { in: ids } }, select: { id: true, entityType: true } }),
        db.companyAddress.findMany({ where: { companyId: { in: ids }, addressType: "REGISTERED_OFFICE", isCurrent: true }, select: { companyId: true, fullAddress: true } }),
      ])
    : [[], []];
  return agreement.entities.map((entity) => {
    const type = companies.find((company) => company.id === entity.id)?.entityType;
    return {
      person: entity.name,
      values: {
        "agreementEntity.name": entity.name,
        "agreementEntity.uen": entity.uen,
        "agreementEntity.entityType": type ? humanizeEnum(type) : "",
        "agreementEntity.registeredAddress": addresses.find((address) => address.companyId === entity.id)?.fullAddress ?? "",
      },
      dates: {},
    };
  });
}
