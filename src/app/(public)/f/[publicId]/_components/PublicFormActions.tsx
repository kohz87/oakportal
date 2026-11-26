import { Button } from "@/components/ui";

export interface PublicFormActionsProps {
  submitUrl: string;
  saveUrl: string;
  canSave: boolean;
}

// Submit comes first in the markup so Enter submits; saving keeps the answers for later.
export function PublicFormActions({ submitUrl, saveUrl, canSave }: PublicFormActionsProps) {
  return (
    <div className="acts" style={{ justifyContent: "flex-end", flexWrap: "wrap" }}>
      <Button type="submit" variant="primary" formAction={submitUrl} icon="send">
        Submit
      </Button>
      {canSave ? (
        <Button type="submit" formAction={saveUrl} formNoValidate>
          Save and continue later
        </Button>
      ) : null}
    </div>
  );
}
