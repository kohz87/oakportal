// Values the edit form starts with. Types only.
export interface ContactFormInitial {
  contactId: string;
  contactType: string;
  fullName: string;
  nationality: string;
  identificationType: string;
  idNumberMasked: string;
  /** The saved main email and phone (edit only). */
  email?: string;
  phone?: string;
  /** The ids of those saved details, so the save can tell if they changed meanwhile. */
  emailDetailId?: string;
  phoneDetailId?: string;
  /** The "Finance matters" / "HR matters" ticks saved on the main email and phone. */
  purposes?: string[];
}
