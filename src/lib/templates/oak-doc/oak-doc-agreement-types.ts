// A company the agreement covers.
export type OakDocAgreementEntity = { id: string; name: string; uen: string };

// One fee on the agreement: the company it is charged to, what it is for, and the amount as printed ("S$1,500.00 per month"; the
// whole-dollar form drops ".00" for a layout that shows round amounts, "S$1,500 per month").
export type OakDocAgreementFee = { entityId: string; description: string; amountText: string; wholeAmountText: string };

// One service in the agreement: its name, its scope-of-work wording with the service's own values filled in (HTML), and its fees.
export type OakDocAgreementService = { id: string; name: string; html: string; fees: OakDocAgreementFee[] };

// The agreement a Word letter is made for, in the order it was drafted. scopeRefusal: why the letter may not be made should it print the services, because the scope of work of one
// cannot print and has a marked blank in its place.
export type OakDocAgreement = { entities: OakDocAgreementEntity[]; services: OakDocAgreementService[]; scopeRefusal?: string };
