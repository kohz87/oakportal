import type { RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";

const person = (kind: string, index: number, name: string, role: string): RepeatPerson => ({
  key: "sample-" + index,
  values: Object.fromEntries(Object.entries({ name, role, email: "person" + index + "@example.com", phone: "+65 6000 000" + index, phoneAfterEmail: " / +65 6000 000" + index, idLabel: "", identificationNumber: "", nationality: "", address: "", appointmentDate: "", isCorporate: "" }).map(([key, value]) => [kind + "." + key, value])),
});

// The made-up signers and authorised representatives the preview of an engagement letter prints.
export const SAMPLE_AGREEMENT_PEOPLE: { signers: RepeatPerson[]; authorisedRepresentatives: RepeatPerson[] } = {
  signers: [person("signer", 1, "First signer", "Director"), person("signer", 2, "Second signer", "Director")],
  authorisedRepresentatives: [person("authorisedRepresentative", 1, "First representative", "Finance manager"), person("authorisedRepresentative", 2, "Second representative", "Office manager")],
};
