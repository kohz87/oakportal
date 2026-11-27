import { AuthCard } from "@/components/auth/AuthCard";
import { ButtonLink } from "@/components/ui/ButtonLink";

// Any address that matches no page at all. Same card as sign-in, so it follows the chosen theme.
export default function RootNotFound() {
  return (
    <main className="auth" id="main">
      <AuthCard title="Page not found" subtitle="There is nothing at this address. Check the link, or go back to the start.">
        <ButtonLink href="/" variant="primary">
          Go to Oakportal
        </ButtonLink>
      </AuthCard>
    </main>
  );
}
