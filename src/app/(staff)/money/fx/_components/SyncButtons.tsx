import { Button } from "@/components/ui";

// The MAS rate import is not switched on yet (DECISIONS.md), so both buttons stay where the mockup puts them, unavailable, and
// each one says why on hover and to screen readers: a button that looks live but can only fail would be worse than one that is plainly off.
// The page shows the same words in plain text, because the hover note is easy to miss: under the title, or in the banner when there are no MAS rates.
export const SYNC_UNAVAILABLE_REASON = "MAS rates can't be fetched automatically yet. Use Add manual rate to enter rates by hand.";

export function SyncButtons() {
  return (
    <>
      <Button reason={SYNC_UNAVAILABLE_REASON}>Sync MAS daily</Button>
      <Button reason={SYNC_UNAVAILABLE_REASON}>Sync MAS monthly</Button>
    </>
  );
}
