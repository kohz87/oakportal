import { Button } from "@/components/ui";
import { createUntitledFormAction } from "../actions/create-untitled-form-action";

// Header "New form": creates an untitled draft and opens its builder.
export function NewFormButton() {
  return (
    <form action={createUntitledFormAction}>
      <Button type="submit" variant="primary" icon="plus">
        New form
      </Button>
    </form>
  );
}
