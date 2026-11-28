import { AuthCard } from "@/components/auth/AuthCard";
import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";

// A signing link that does not resolve: unknown, replaced by a newer link, or cleared (voided envelope, a signer removed). A declined
// or expired envelope's links still resolve and open their own closed screen, not this one.
export function NotActiveCard() {
  return (
<AuthCard title={DEAD_LINK_TITLE} subtitle={DEAD_LINK_TEXT} />
  );
}
