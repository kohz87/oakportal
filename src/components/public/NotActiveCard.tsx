import { AuthCard } from "@/components/auth/AuthCard";

// A signing link that does not resolve: unknown, replaced by a newer link, or cleared (voided envelope, a signer removed). A declined
// or expired envelope's links still resolve and open their own closed screen, not this one.
export function NotActiveCard() {
  return (
    <AuthCard
      title="This link no longer works"
      subtitle="Ask the person who sent it to check the link and send it again."
    />
  );
}
