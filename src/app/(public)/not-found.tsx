import { AuthCard } from "@/components/auth/AuthCard";
import { ButtonLink } from "@/components/ui/ButtonLink";

// Shown when a client link (signing, form, request, certificate) does not match anything. Says nothing about why.
export default function PublicNotFound() {
  return (
    <AuthCard
      title="This link is not valid"
      subtitle="It may have expired, been replaced or been typed incorrectly. Ask the person who sent it for a fresh link."
    >
      <ButtonLink href="/login" variant="default">
        Go to sign in
      </ButtonLink>
    </AuthCard>
  );
}
