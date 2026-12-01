// The contact fields a list row needs. The encrypted ID number is never loaded for a list (a separate check says whether one is recorded).
export const CONTACT_LIST_SELECT = {
  id: true,
  contactType: true,
  fullName: true,
  corporateName: true,
  identificationType: true,
  idNumberPrefix: true,
  idNumberLast4: true,
  nationality: true,
  isActive: true,
  updatedAt: true,
} as const;
