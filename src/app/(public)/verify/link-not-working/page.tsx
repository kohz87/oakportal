import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { PublicFooter } from "@/components/public/PublicFooter";

export const metadata: Metadata = { title: "This download link does not work · Oakportal" };

// Shown when a signed-document download link is expired, altered or unknown. It says nothing about the document
// itself: a stranger must not learn whether an ID exists. The footer names no firm for the same reason.
export default function LinkNotWorkingPage() {
  return (
    <>
      <AuthCard
        title="This download link does not work"
        subtitle="Download links stop working after 7 days, and a link that was shortened or changed does not open. For a fresh copy, ask the person who sent you the document."
      />
      <PublicFooter />
    </>
  );
}
