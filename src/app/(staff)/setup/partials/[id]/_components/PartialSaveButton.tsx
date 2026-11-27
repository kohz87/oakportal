"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui";

export interface PartialSaveButtonProps {
  intent: "draft" | "publish";
  primary?: boolean;
  children: ReactNode;
}

// A header button that submits the partial's editor form (it sits outside the form). It writes its intent into the form's
// hidden intent field on click, because a submit button outside the form does not reliably send its own name and value.
export function PartialSaveButton({ intent, primary, children }: PartialSaveButtonProps) {
  return (
    <Button
      type="submit"
      form="partial-form"
      name="intent"
      value={intent}
      variant={primary ? "primary" : "default"}
      onClick={() => {
        const field = document.getElementById("partial-intent");
        if (field instanceof HTMLInputElement) field.value = intent;
      }}
    >
      {children}
    </Button>
  );
}
