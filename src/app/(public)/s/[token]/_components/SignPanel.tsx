import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { Button } from "@/components/ui/Button";
import { SignDocumentFields } from "./SignDocumentFields";
import { SignatureCanvas } from "./SignatureCanvas";
import { DeclinePanel } from "./DeclinePanel";

// The signing form: the documents, the answers, and one signature drawn or typed. Posts to the sign route.
export function SignPanel({ token, session }: { token: string; session: SigningSessionView }) {
  const signatureFields = session.documents.flatMap((d) => d.fields).filter((f) => f.type === "SIGNATURE" || f.type === "INITIALS");
  return (
    <>
      <section className="card">
        {session.envelope.message ? <p>{session.envelope.message}</p> : null}
        {session.documents.map((doc) => (
          <SignDocumentFields key={doc.id} doc={doc} />
        ))}
      </section>
      <form method="post" action={"/s/" + encodeURIComponent(token) + "/sign"} className="card">
        {signatureFields.length > 0 ? <SignatureCanvas /> : null}
        <Button type="submit" variant="primary">Sign</Button>
      </form>
      <DeclinePanel token={token} />
    </>
  );
}
