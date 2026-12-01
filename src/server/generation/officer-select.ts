// The officer columns a Word template's lists read (the ID number only as its stored prefix and last four).
export const OFFICER_SELECT = {
  id: true,
  contactId: true,
  role: true,
  name: true,
  identificationType: true,
  idNumberPrefix: true,
  idNumberLast4: true,
  nationality: true,
  address: true,
  appointmentDate: true,
} as const;
