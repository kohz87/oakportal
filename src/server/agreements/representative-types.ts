// One authorised representative as the agreement pins it: the name and post, and the contact details at drafting time. id: the post they were chosen by, or "contact:<id>".
export type AuthorizedRepresentativeSnapshot = {
  id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
};
