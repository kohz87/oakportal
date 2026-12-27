import { endSentence } from "@/lib/labels/end-sentence";
// Flags a person should see before accepting. They are stored in Proposal.changes.flags.
export function buildBizfileFlags(input: {
  extractedUen: string | null;
  companyUen: string;
  otherCompanyName: string | null;
}): string[] {
  const flags: string[] = [];
  if (input.extractedUen && input.extractedUen !== input.companyUen) {
    flags.push(
      "The UEN on this BizFile is " + input.extractedUen + ", not this company's UEN (" + input.companyUen + "). Check that the right company was chosen.",
    );
  }
  if (input.otherCompanyName) {
    flags.push(endSentence("This UEN is already on another company in this workspace: " + input.otherCompanyName) + " Possible duplicate.");
  }
  return flags;
}
