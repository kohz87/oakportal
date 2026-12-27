// Where a person in a company's list comes from: its officers, its shareholders, or any contact in the workspace (searched).
export type PartySource = "officers" | "shareholders" | "contacts";

// One person as the generation wizard lists them. key is "contact:<id>" when the person is a contact, else "officer:<id>" or
// "shareholder:<id>". roles are the posts they hold (officers); sources are the lists they appear in. detail tells two people of one name apart (tellApart), or two searched contacts (e-mail,
// else a company they belong to). records are the keys of their posts and holdings themselves, by which an agreement names people. The full ID number never appears here.
export type Party = { key: string; name: string; roles: string[]; sources: PartySource[]; corporate: boolean; detail?: string; records?: string[] };

// How a template tag picks people: the sources offered, whether one person is picked (single) or many, the officer roles allowed
// (empty = any), and whether everyone is listed by default (defaultAll). namespace is the name the person's values print under.
export type PartyRule = { namespace: string; sources: PartySource[]; single: boolean; officerRoles: string[]; defaultAll: boolean };

// Picked people by company, then by section tag: the party keys picked, in pick order.
export type PartyPicks = Record<string /*companyId*/, Record<string /*tag*/, string[] /*keys*/>>;

// One row of a company's people as the database holds them (officer, shareholder or contact link). Server only: numberKey and the
// contact's own stay on the server and never reach the browser. person and self: whose it is (whoseRows). detail: what tells the person from another of the same name.
export type PartyRow = { id: string; source: PartySource; contactId: string | null; numberKey: string | null; contactName?: string | null; contactNumberKey?: string | null; name: string; role: string; corporate: boolean; self?: string; person?: string; detail?: string };
