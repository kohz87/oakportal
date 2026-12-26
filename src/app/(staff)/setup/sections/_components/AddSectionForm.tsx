"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { NewSectionValues } from "@/lib/templates/library/new-section-values";
import { WriteSectionForm } from "@/components/sections/WriteSectionForm";
import { useToast } from "@/components/ui";
import { createSectionAction } from "../actions/create-section-action";

// What a new section of the library starts with. Adding it opens its page.
export function AddSectionForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const add = (values: NewSectionValues) => {
    setError(null);
    start(async () => {
      try {
        const result = await createSectionAction(values);
        if (!result.ok || !result.id) return setError(result.error ?? "The section could not be added.");
        toast("Section added to the library.");
        router.push("/setup/sections/" + result.id);
      } catch (err) {
        unstable_rethrow(err);
        setError("Couldn't reach the server. Check your connection and try again.");
      }
    });
  };
  return <WriteSectionForm busy={pending} error={error} onAdd={add} onCancel={onCancel} />;
}
