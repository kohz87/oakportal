"use client";

import { useToast } from "@/components/ui";
import { toastOnFailure } from "./toast-on-failure";

// Wraps a form action so a refusal also shows as a toast. Forms that live in a "more" menu lose their inline error when the
// menu closes (the form unmounts); the wrapped action keeps running and the toast still shows.
export function useToastedAction<S, R extends S>(
  action: (previous: S, formData: FormData) => Promise<R>,
  failureText: (result: R) => string | null,
): (previous: S, formData: FormData) => Promise<R> {
  const { toast } = useToast();
  return (previous, formData) => toastOnFailure(action, failureText, toast, previous, formData);
}
