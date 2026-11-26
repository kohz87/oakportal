import { AuthCard } from "@/components/auth/AuthCard";

// Placeholder for signing, form and document-request links until those features are built.
export function NotActiveCard() {
  return (
    <AuthCard
      title="This link is not active yet"
      subtitle="Ask the person who sent it to check the link and send it again."
    />
  );
}
