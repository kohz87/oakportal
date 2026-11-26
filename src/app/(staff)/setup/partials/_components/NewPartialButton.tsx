"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { createPartialAction } from "../actions/create-partial-action";

// Creates an empty partial and opens its editor.
export function NewPartialButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const create = () =>
    start(async () => {
      const result = await createPartialAction();
      if (result.ok && result.id) {
        router.push("/setup/partials/" + result.id);
        return;
      }
      setError(result.error ?? "The partial could not be created.");
    });
  return (
    <>
      <Button variant="primary" icon="plus" disabled={pending} onClick={create}>
        New Word partial
      </Button>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </>
  );
}
