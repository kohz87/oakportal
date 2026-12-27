import type { SectionRepeat, SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { PERSON_FIELDS } from "./person-fields";
import { personRuleHolds } from "./person-rule-holds";
import type { RepeatPerson } from "./to-repeat-rows";

const NAMES: Record<Exclude<SectionRepeat, "resolutions">, [name: string, role: string]> = {
  directors: ["Sample director", "Director"],
  shareholders: ["Sample shareholder", ""],
  contacts: ["Sample contact", "Finance manager"],
  officers: ["Sample officer", "Director"],
  signers: ["Sample signer", "Director"],
  authorisedRepresentatives: ["Sample representative", "Finance manager"],
};

// Somebody made up for the preview of a template, whose name says so, with something in everything the list can print about a person. number: which one of the list. rule: what they have to meet, so that a section for
// some people only ("companies only") prints too.
export function samplePerson(repeat: Exclude<SectionRepeat, "resolutions">, number: number, rule: SectionRule | null = null): RepeatPerson {
  const [name, role] = NAMES[repeat];
  const about: Record<string, string> = {
    name: name + " " + number,
    role,
    email: "sample" + number + "@example.com",
    phone: "+65 6000 000" + number,
    phoneAfterEmail: " / +65 6000 000" + number,
    idLabel: "ID no.",
    identificationNumber: "SAMPLE" + number,
    nationality: "Singaporean",
    address: number + " Sample Street, Singapore 000000",
    appointmentDate: "1 January 2026",
    shareClass: "Ordinary",
    numberOfShares: "1,000",
    percentageHeld: "50.00%",
    isCorporate: "",
  };
  const values = Object.fromEntries(PERSON_FIELDS[repeat].map(({ key }) => [key, about[key.split(".")[1]!] ?? ""]));
  if (!rule) return { key: "sample-" + number, values };
  const met = [values[rule.field] ?? "", "Yes", "Other", ...(rule.op === "truthy" ? [] : [rule.value])].map((value) => ({ key: "sample-" + number, values: { ...values, [rule.field]: value } }));
  return met.find((row) => personRuleHolds({ repeat, rule }, row)) ?? met[0]!;
}
