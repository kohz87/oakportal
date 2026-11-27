import { Button } from "@/components/ui";
import type { SpecimenKind } from "@/server/profile/schemas";
import { removeSpecimenAction } from "../actions/remove-specimen-action";

// Removes the saved image of one kind.
export function RemoveSpecimenForm({ kind, label }: { kind: SpecimenKind; label: string }) {
  return (
    <form action={removeSpecimenAction} className="spec-remove">
      <input type="hidden" name="kind" value={kind} />
      <Button type="submit" variant="danger">
        Remove {label}
      </Button>
    </form>
  );
}
