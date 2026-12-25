import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import type { DraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { formatDate } from "@/lib/time/format";
import { formatDateTime } from "@/lib/time/format-date-time";
import { buildSignDocuments } from "../_lib/build-sign-documents";
import { fieldProblemText } from "../_lib/field-problem-text";
import { orderSignerFields } from "../_lib/order-signer-fields";
import { otherSignatureMarks } from "../_lib/other-signature-marks";
import { problemFocusId } from "../_lib/problem-focus-id";
import type { OthersNote } from "../_lib/signing-model";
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
  /** What to say of others on these documents: somebody may still fill in boxes, or what they filled in could not be read. */
  othersNote?: OthersNote | null;
  /** The signer's saved progress; null when it could not be read. Not given in a staff preview. */
  draft?: DraftAnswers | null;
  /** A staff signer's saved pictures. */
  saved?: { signature?: string; initials?: string };
}

// The signing screen: the working surface (header, documents, fields), with nothing above it that would push the document down.
// The sender's message is not shown here; it goes out in the invitation email. This part runs on the server and hands the surface plain data only, so no stored file id reaches the browser. In a staff preview (previewEnvelopeId set)
// the PDFs are read through the staff route, not the signing link, and nothing can be written.
export function SignPanel({ token, session, previewEnvelopeId, problems = [], senderName = null, others = [], othersNote = null, draft, saved }: SignPanelProps) {
  const fileUrl = (documentId: string) =>
    previewEnvelopeId
      ? "/documents/esigning/" + encodeURIComponent(previewEnvelopeId) + "/documents/" + encodeURIComponent(documentId) + "/file"
      : "/s/" + encodeURIComponent(token) + "/documents/" + encodeURIComponent(documentId) + "/file";
  const documents = buildSignDocuments(session.documents, fileUrl, formatDate(new Date()));
  const names = new Map(orderSignerFields(session.documents).map((entry) => [entry.id, entry]));
  const notes = problems.flatMap((problem) => {
    const entry = names.get(problem.fieldId);
    return entry ? [{ fieldId: problem.fieldId, message: fieldProblemText(problem.why, entry), at: problem.at }] : [];
  });
  const company = session.envelope.companyName;
  // The company is what the envelope is about, not the sender's firm, so the two are worded apart.
  const from = [senderName ? "Sent by " + senderName : "", company ? "For " + company : ""].filter(Boolean).join(" · ");
  return (
    <SigningSurface
      token={token}
      title={session.envelope.title}
      from={from}
      signerName={session.recipient.name}
      initialsSuggestion={suggestInitials(session.recipient.name)}
      documents={documents}
      marks={otherSignatureMarks(others, token)}
      othersNote={othersNote}
      problems={notes}
      focusFieldId={problemFocusId(problems, new Set(names.keys()))}
      frozen={previewEnvelopeId !== undefined}
      draft={draft}
      saved={saved}
      expiresLabel={session.envelope.expiresAt ? formatDateTime(session.envelope.expiresAt) : null}
      requiresCode={session.recipient.requiresAccessCode}
    />
  );
}
