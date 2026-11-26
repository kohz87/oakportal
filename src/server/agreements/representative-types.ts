// One authorised representative as the agreement pins it: the officer's name and role, and the contact details at drafting time.
export type AuthorizedRepresentativeSnapshot = {
  id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
};
