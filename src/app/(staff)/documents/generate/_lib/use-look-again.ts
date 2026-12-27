"use client";

import { useEffect, useRef } from "react";
import { lacksAgreement } from "./lacks-agreement";
import type { SetupDocuments } from "./use-setup-documents";

// Back at this window, the companies without a service agreement a document needs are read again: one may have been started in another window meanwhile. One round at a time, which ends when the page has
// something else to do.
export function useLookAgain(documents: SetupDocuments, companyIds: readonly string[], active: boolean): void {
  const now = useRef({ documents, companyIds, active });
  useEffect(() => {
    now.current = { documents, companyIds, active };
  });
  useEffect(() => {
    let isLooking = false;
    const isWaiting = (id: string) => {
      const company = now.current.documents.opened()[id];
      return company !== undefined && Object.keys(company.agreements).some((templateId) => lacksAgreement(company, templateId));
    };
    const look = async () => {
      if (isLooking || !now.current.active || document.visibilityState !== "visible") return;
      isLooking = true;
      try {
        for (const id of now.current.companyIds.filter(isWaiting)) {
          if (!now.current.active) break;
          if (now.current.companyIds.includes(id)) await now.current.documents.read(id);
        }
      } finally {
        isLooking = false;
      }
    };
    const onBack = () => void look();
    window.addEventListener("focus", onBack);
    return () => {
      now.current = { ...now.current, active: false };
      window.removeEventListener("focus", onBack);
    };
  }, []);
}
