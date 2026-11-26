"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { createTemplateAction } from "../actions/create-template-action";

// Creates an empty template and opens its editor.
export function NewTemplateButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const create = () =>
    start(async () => {
      const result = await createTemplateAction({});
      if (result.ok && result.id) {
        router.push("/setup/templates/" + result.id);
        return;
      }
      setError(result.error ?? "The template could not be created.");
    });
  return (
    <>
      <Button variant="primary" icon="plus" disabled={pending} onClick={create}>
        New Word template
      </Button>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </>
  );
}
