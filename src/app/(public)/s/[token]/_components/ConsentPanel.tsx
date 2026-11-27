import { CONSENT_TEXT } from "@/server/esigning/public/consent-text";
import { Button } from "@/components/ui/Button";

export function ConsentPanel({ token }: { token: string }) {
  return (
    <section className="card">
      <h2>Before you sign</h2>
      <p className="auth-sub">{CONSENT_TEXT}</p>
      <form method="post" action={"/s/" + encodeURIComponent(token) + "/consent"} className="auth-f">
        <Button type="submit" variant="primary">I agree, continue</Button>
      </form>
    </section>
  );
}
