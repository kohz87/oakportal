import { AuthCard } from "@/components/auth/AuthCard";
import { PublicFooter } from "@/components/public/PublicFooter";
import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";

// Shown when a client link (signing, form, request, certificate) does not match anything. Says nothing about why.
// No button: clients have nowhere to go from here, and the sign-in page is not on the public host.
export default function PublicNotFound() {
  return (
    <>
      <AuthCard title={DEAD_LINK_TITLE} subtitle={DEAD_LINK_TEXT} />
      <PublicFooter />
    </>
  );
}
