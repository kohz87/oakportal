"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { TemplateActionState } from "../../../../_lib/template-action-state";
import { convertWordTemplateAction } from "../actions/convert-word-template-action";

// Makes the Oakportal version. The page then shows its report; a refusal is said beside the button.
export function ConvertButton({ templateId, again }: { templateId: string; again: boolean }) {
  const [state, action, pending] = useActionState<TemplateActionState>(convertWordTemplateAction.bind(null, templateId), {});
  return (
    <form action={action} className="stack">
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Making it" : again ? "Make another" : "Make it"}
        </Button>
      </div>
      {state.error ? (
        <p role="alert" className="form-error full">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
