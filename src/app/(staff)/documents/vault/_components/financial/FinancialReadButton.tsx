"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import type { FinancialActionResult } from "@/server/vault/financial/financial-types";

export interface FinancialReadButtonProps {
  documentId: string;
  // False when no AI connector is set up; the button then says so instead of failing.
  available: boolean;
  readAction: (input: { documentId: string }) => Promise<FinancialActionResult>;
}

// "Read as invoice or receipt": the AI reads the page text of the document and the details go to review.
export function FinancialReadButton({ documentId, available, readAction }: FinancialReadButtonProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const read = () =>
    startTransition(async () => {
      const result = await readAction({ documentId });
      setMessage(result.message);
      if (result.ok) router.refresh();
    });

  return (
    <div className="stack">
      <div className="acts">
        <Button onClick={read} disabled={pending || !available}>
          {pending ? "Reading…" : "Read as invoice or receipt"}
        </Button>
      </div>
      {available ? null : <p className="mut">No AI connector is set up, so this document cannot be read for you.</p>}
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}
