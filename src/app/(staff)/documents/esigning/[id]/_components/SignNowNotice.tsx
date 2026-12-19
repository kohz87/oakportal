import { Card } from "@/components/ui";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { SignNowButtons } from "./SignNowButtons";

// The envelope page's standing action for a signer who is also signed in and whose turn it is. It is absent for everyone else.
export function SignNowNotice({ envelopeId, selfSign }: { envelopeId: string; selfSign: SelfSign }) {
  return (
    <Card className="esg-signnow" title="It is your turn to sign" subtitle="You are a signer on this envelope.">
      <SignNowButtons envelopeId={envelopeId} selfSign={selfSign} standing />
    </Card>
  );
}
