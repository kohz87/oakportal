"use client";

import { useEffect, useState } from "react";
import type { WizardSigner } from "../_lib/wizard-types";
import { listSignerEmailCompaniesAction } from "../actions/list-signer-email-companies-action";

// The company each signer's email is kept for, when it is not the envelope's, by signer id. Asked again when a signer's email or the company
// changes; asked of the server, so it still shows when a draft is opened again. Nothing is marked when it cannot be read.
export function useSignerEmailCompanies(signers: readonly WizardSigner[], companyId: string | null): Record<string, string> {
  const [companies, setCompanies] = useState<Record<string, string>>({});
  const asked = JSON.stringify({
    companyId,
    signers: signers.flatMap((signer) => (signer.contactId && signer.email ? [{ id: signer.id, contactId: signer.contactId, email: signer.email }] : [])),
  });
  useEffect(() => {
    let cancelled = false;
    const input = JSON.parse(asked) as { signers: unknown[] };
    if (input.signers.length === 0) {
      setCompanies({});
      return;
    }
    listSignerEmailCompaniesAction(input)
      .then((result) => {
        if (!cancelled) setCompanies(result.ok ? result.companies : {});
      })
      .catch(() => {
        if (!cancelled) setCompanies({});
      });
    return () => {
      cancelled = true;
    };
  }, [asked]);
  return companies;
}
