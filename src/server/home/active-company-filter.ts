// Where-fragments that hide rows belonging to an archived company. Rows with no company (ad hoc) stay.
// NOT(company is archived) is true for a null company, unlike company: { deletedAt: null }.
export const ACTIVE_COMPANY = { NOT: { company: { deletedAt: { not: null } } } } as const;
export const ACTIVE_PRIMARY_COMPANY = { NOT: { primaryCompany: { deletedAt: { not: null } } } } as const;
