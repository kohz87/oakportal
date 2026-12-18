// A contact detail as the main-detail lookups see it. companyId is set for a detail tied to one company.
export type PickableDetail = { detailType: string; value: string; isPrimary?: boolean; companyId?: string | null };

// The one rule for what counts as general: tied to no company. Only a general detail can be Main. Queries that write Main add
// this where-clause; rows already loaded go through mainContactDetail, which reads the same constant.
export const GENERAL_DETAIL_WHERE = { companyId: null } as const;

// The contact's Main email or phone: the first general detail of the type (no company tied) marked primary, else the first general one.
// Details tied to a company are never Main. Rows must already be in display order.
export function mainContactDetail<T extends PickableDetail>(details: readonly T[], type: "EMAIL" | "PHONE"): T | undefined {
  const general = details.filter((detail) => detail.detailType === type && (detail.companyId ?? null) === GENERAL_DETAIL_WHERE.companyId);
  return general.find((detail) => detail.isPrimary) ?? general[0];
}
