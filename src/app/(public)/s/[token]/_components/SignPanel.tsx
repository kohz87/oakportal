import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import { formatDate } from "@/lib/time/format";
import { buildSignDocuments } from "../_lib/build-sign-documents";
import { fieldProblemText } from "../_lib/field-problem-text";
import { orderSignerFields } from "../_lib/order-signer-fields";
import { otherSignatureMarks } from "../_lib/other-signature-marks";
import { problemFocusId } from "../_lib/problem-focus-id";
import { suggestInitials } from "../_lib/suggest-initials";
import { SigningSurface } from "./SigningSurface";

export interface SignPanelProps {
  token: string;
  session: SigningSessionView;
  previewEnvelopeId?: string;
  // Fields a refused sign attempt named.
  problems?: FieldProblem[];
  senderName?: string | null;
  others?: OtherSignatureRow[];
}

// The signing screen: the sender's message, then the working surface (header, documents, fields). This part runs on the server
// and hands the surface plain data only, so no stored file id reaches the browser. In a staff preview (previewEnvelopeId set)
// the PDFs are read through the staff route, not the signing link, and nothing can be written.
export function SignPanel({ token, session, previewEnvelopeId, problems = [], senderName = null, others = [] }: SignPanelProps) {
  const fileUrl = (documentId: string) =>
    previewEnvelopeId
      ? "/documents/esigning/" + encodeURIComponent(previewEnvelopeId) + "/documents/" + encodeURIComponent(documentId) + "/file"
      : "/s/" + encodeURIComponent(token) + "/documents/" + encodeURIComponent(documentId) + "/file";
  const documents = buildSignDocuments(session.documents, fileUrl, formatDate(new Date()));
  const names = new Map(orderSignerFields(session.documents).map((entry) => [entry.id, entry]));
  const notes = problems.flatMap((problem) => {
    const entry = names.get(problem.fieldId);
    return entry ? [{ fieldId: problem.fieldId, message: fieldProblemText(problem.why, entry) }] : [];
  });
  const company = session.envelope.companyName;
  // The company is what the envelope is about, not the sender's firm, so the two are worded apart.
  const from = [senderName ? "Sent by " + senderName : "", company ? "For " + company : ""].filter(Boolean).join(" · ");
  return (
    <>
      {session.envelope.message ? (
        <section className="card">
          <p className="auth-sub">{session.envelope.message}</p>
        </section>
      ) : null}
      <SigningSurface
        token={token}
        title={session.envelope.title}
        from={from}
        signerName={session.recipient.name}
        initialsSuggestion={suggestInitials(session.recipient.name)}
        documents={documents}
        marks={otherSignatureMarks(others, token)}
        problems={notes}
        focusFieldId={problemFocusId(problems, new Set(names.keys()))}
        frozen={previewEnvelopeId !== undefined}
      />
    </>
  );
}
