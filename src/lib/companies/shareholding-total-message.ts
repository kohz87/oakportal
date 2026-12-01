import { percentToHundredths } from "./percent-to-hundredths";

const WHOLE = 10000;

// The message for a holding that would take a company's shareholdings past 100 %, or null when the total is fine.
// "others" is what the other current holders already hold; "adding" is the holding being saved. Both are percentages.
export function shareholdingTotalMessage(
  others: string | number | null | undefined,
  adding: string | number | null | undefined,
): string | null {
  const before = percentToHundredths(others);
  const added = percentToHundredths(adding);
  if (before + added <= WHOLE) return null;
  const room = Math.max(WHOLE - before, 0);
  return (
    "Shareholdings would total " + (before + added) / 100 + "%. The other current shareholders already hold " + before / 100 +
    "%, so this holding can be at most " + room / 100 + "%."
  );
}
