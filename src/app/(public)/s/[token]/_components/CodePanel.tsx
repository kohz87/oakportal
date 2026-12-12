import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";

// Two plain forms: ask for a code by email, then type the code. Each posts to its own route.
export function CodePanel({ token, email, title = "Enter your code", intro }: { token: string; email: string | null; title?: string; intro?: string }) {
  const base = "/s/" + encodeURIComponent(token);
  return (
    <section className="card">
      <h2>{title}</h2>
      {intro ? <p className="auth-sub">{intro}</p> : null}
      <p className="auth-sub">We will email a six-digit code to {email ? "your address on file" : "the address on file"}.</p>
      <form method="post" action={base + "/code"}>
        <Button type="submit">Send me a code</Button>
      </form>
      <form method="post" action={base + "/verify-code"} className="auth-f">
        <label htmlFor="code">Six-digit code</label>
        <TextInput id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="mono" />
        <Button type="submit" variant="primary">Continue</Button>
      </form>
    </section>
  );
}
