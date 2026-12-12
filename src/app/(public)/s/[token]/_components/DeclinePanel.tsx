import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";

export function DeclinePanel({ token }: { token: string }) {
  return (
    <details className="card">
      <summary>I do not want to sign</summary>
      <form method="post" action={"/s/" + encodeURIComponent(token) + "/decline"} className="auth-f">
        <p className="auth-sub" id="decline-effect">
          Declining stops the whole envelope for everyone. No one else can sign it. The sender and the firm&apos;s staff will see
          your name and your reason.
        </p>
        <label htmlFor="reason">Why?</label>
        <TextArea id="reason" name="reason" aria-describedby="decline-effect" required minLength={3} maxLength={500} />
        <Button type="submit">Decline</Button>
      </form>
    </details>
  );
}
