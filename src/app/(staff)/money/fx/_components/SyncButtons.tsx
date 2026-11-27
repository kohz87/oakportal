import { DeferredControl } from "@/components/ui";

// The MAS rate sync waits for the MAS connector (DECISIONS.md), so both buttons stay where the mockup puts them,
// disabled, with a quiet note.
export function SyncButtons() {
  return (
    <>
      <DeferredControl label="Sync MAS daily" connector="MAS" />
      <DeferredControl label="Sync MAS monthly" connector="MAS" />
    </>
  );
}
