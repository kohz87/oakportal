// The posts an officer of a company can hold (the OfficerRole of the records), as a list tag names them: "repeat.officers.secretary+ceo".
export const OFFICER_POSTS = ["director", "managing-director", "alternate-director", "nominee-director", "secretary", "ceo", "cfo", "auditor", "liquidator", "receiver", "judicial-manager"] as const;
export type OfficerPost = (typeof OFFICER_POSTS)[number];
