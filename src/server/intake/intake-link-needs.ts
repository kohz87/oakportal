// Which records the open fields of an intake item would write to: a "company." field needs a company, a "contact." field a contact.
// Rejected fields are ignored. While an item proposes a new contact, its "contact." fields go into that contact, so none needs linking.
export interface IntakeLinkNeeds {
  company: boolean;
  contact: boolean;
}

export function intakeLinkNeeds(fields: readonly { fieldKey: string; decision: string }[]): IntakeLinkNeeds {
  const open = fields.filter((field) => field.decision !== "REJECTED");
  return {
    company: open.some((field) => field.fieldKey.startsWith("company.")),
    contact: !open.some((field) => field.fieldKey === "newContact.fullName") && open.some((field) => field.fieldKey.startsWith("contact.")),
  };
}
