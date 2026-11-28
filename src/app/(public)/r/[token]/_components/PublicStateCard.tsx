import { AuthCard } from "@/components/auth/AuthCard";
import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";

export interface PublicStateCardProps {
  state: "inactive" | "cancelled" | "expired";
}

// Shown when a link does not lead to an open request. Says nothing about the company or the people involved.
export function PublicStateCard({ state }: PublicStateCardProps) {
  if (state === "cancelled") {
    return (
      <AuthCard
        title="This request was cancelled"
        subtitle="You do not need to send anything. Ask the person who sent it if you have questions."
      />
    );
  }
  if (state === "expired") {
    return (
      <AuthCard
        title="This link has expired"
        subtitle="Ask the person who sent it for a new link if you still need to send documents."
      />
    );
  }
  return (
<AuthCard title={DEAD_LINK_TITLE} subtitle={DEAD_LINK_TEXT} />
  );
}
