import { Button } from "@/components/ui";

export const MAS_SYNC_NOTE = "MAS sync is set up in Setup › Connectors";

// The MAS sync buttons. They stay disabled until the connector exists; the note says where it is set up.
export function SyncButtons() {
  return (
    <>
      <Button disabled title={MAS_SYNC_NOTE}>
        Sync MAS daily
      </Button>
      <Button disabled title={MAS_SYNC_NOTE}>
        Sync MAS monthly
      </Button>
    </>
  );
}
