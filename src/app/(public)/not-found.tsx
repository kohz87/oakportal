import { AuthCard } from "@/components/auth/AuthCard";

// Shown when a client link (signing, form, request, certificate) does not match anything. Says nothing about why.
// No button: clients have nowhere to go from here, and the sign-in page is not on the public host.
export default function PublicNotFound() {
  return (
    <AuthCard
      title="This link is not valid"
      subtitle="It may have expired, been replaced or been typed incorrectly. Ask the person who sent it for a fresh link."
    />
  );
}
