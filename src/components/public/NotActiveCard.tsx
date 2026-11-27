import { AuthCard } from "@/components/auth/AuthCard";

// A signing link that does not resolve: unknown, replaced by a newer link, or cleared because the envelope was voided or declined.
export function NotActiveCard() {
  return (
    <AuthCard
      title="This link no longer works"
      subtitle="Ask the person who sent it to check the link and send it again."
    />
  );
}
