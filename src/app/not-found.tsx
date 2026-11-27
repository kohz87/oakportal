import { AuthCard } from "@/components/auth/AuthCard";
import { ButtonLink } from "@/components/ui/ButtonLink";

// Any address that matches no page at all. Same card as sign-in, so it follows the chosen theme.
// On the public host clients get no way into the staff portal; staff get a link back to the start.
export default function RootNotFound() {
  const publicSurface = process.env.APP_SURFACE === "public";
  return (
    <main className="auth" id="main">
      <AuthCard
        title="Page not found"
        subtitle={publicSurface ? "There is nothing at this address. Check the link you were sent." : "There is nothing at this address. Check the link, or go back to the start."}
      >
        {publicSurface ? null : (
          <ButtonLink href="/" variant="primary">
            Go to Oakportal
          </ButtonLink>
        )}
      </AuthCard>
    </main>
  );
}
