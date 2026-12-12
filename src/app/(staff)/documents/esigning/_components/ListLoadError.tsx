"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui";

// Shown in place of the list when it cannot be loaded. Try again asks the server for the page once more.
export function ListLoadError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <section className="card" role="alert">
      <p>We could not load the envelopes.</p>
      <p className="foot-note">
        Try again in a moment. If it keeps happening, ask an admin.
      </p>
      <Button
        variant="primary"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? "Trying again…" : "Try again"}
      </Button>
    </section>
  );
}
