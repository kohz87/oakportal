import { DeferredControl } from "@/components/ui";

// The MAS rate import is not switched on yet (DECISIONS.md), so both buttons stay where the mockup puts them, unavailable, and a
// visible line says why: a button that looks live but can only fail would be worse than one that is plainly off.
export function SyncButtons() {
  return (
    <>
      <DeferredControl label="Sync MAS daily" connector="MAS" />
      <DeferredControl label="Sync MAS monthly" connector="MAS" />
    </>
  );
}
