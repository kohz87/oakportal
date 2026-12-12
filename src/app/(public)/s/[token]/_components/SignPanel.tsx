import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/time/format";
import { fieldProblemText } from "../_lib/field-problem-text";
import { orderSignerFields } from "../_lib/order-signer-fields";
import { problemFocusId } from "../_lib/problem-focus-id";
import { suggestInitials } from "../_lib/suggest-initials";
import { SignDocumentFields } from "./SignDocumentFields";
import { SignDocumentPages, type SignDocumentView } from "./SignDocumentPages";
import { SignForm } from "./SignForm";
import { SignatureCanvas } from "./SignatureCanvas";
import { DeclinePanel } from "./DeclinePanel";

// The signing screen: the signer's own documents with their field boxes, then one form that holds every answer, the
// signature and (for Initials fields) the separate initials, drawn or typed, and the Sign button, so everything posts to the sign route together.
// In a staff preview (previewEnvelopeId set) the PDFs are read through the staff route, not the signing link.
export interface SignPanelProps {
  token: string;
  session: SigningSessionView;
  previewEnvelopeId?: string;
  // Fields a refused sign attempt named.
  problems?: FieldProblem[];
}

export function SignPanel({ token, session, previewEnvelopeId, problems = [] }: SignPanelProps) {
  const entries = orderSignerFields(session.documents);
  const names = new Map(entries.map((e) => [e.id, e]));
  const today = formatDate(new Date());
  const signatureProblem = problems.find((p) => p.why === "signature");
  const initialsProblem = problems.find((p) => p.why === "initials");
  const fieldTypes = new Set(session.documents.flatMap((d) => d.fields).map((f) => f.type));
  const needsSignature = fieldTypes.has("SIGNATURE");
  const needsInitials = fieldTypes.has("INITIALS");
  const pages: SignDocumentView[] = session.documents.map((doc) => ({
    id: doc.id,
    name: doc.fileName,
    pageCount: doc.pageCount,
    fileUrl: previewEnvelopeId
      ? "/documents/esigning/" + encodeURIComponent(previewEnvelopeId) + "/documents/" + encodeURIComponent(doc.id) + "/file"
      : "/s/" + encodeURIComponent(token) + "/documents/" + encodeURIComponent(doc.id) + "/file",
    fields: doc.fields.map((f) => ({
      id: f.id,
      page: f.pageNumber,
      x: f.xPercent,
      y: f.yPercent,
      width: f.widthPercent,
      height: f.heightPercent,
      type: f.type,
      label: names.get(f.id)?.name ?? f.label,
      value: f.type === "DATE_SIGNED" ? today : (f.value ?? ""),
    })),
  }));
  return (
    <>
      {session.envelope.message ? (
        <section className="card">
          <p className="auth-sub">{session.envelope.message}</p>
        </section>
      ) : null}
      <SignDocumentPages documents={pages} />
      <SignForm
        token={token}
        needsSignature={needsSignature}
        needsInitials={needsInitials}
        focusId={problemFocusId(problems, new Set(names.keys()))}
      >
        {session.documents.map((doc) => (
          <SignDocumentFields key={doc.id} doc={doc} entries={entries} problems={problems} />
        ))}
        {needsSignature ? (
          <div id="signature-area" tabIndex={-1}>
            <SignatureCanvas kind="signature" />
            {signatureProblem && names.get(signatureProblem.fieldId) ? (
              <p className="form-error full" role="alert">
                {fieldProblemText("signature", names.get(signatureProblem.fieldId)!)}
              </p>
            ) : null}
          </div>
        ) : null}
        {needsInitials ? (
          <div id="initials-area" tabIndex={-1}>
            <SignatureCanvas kind="initials" suggestion={suggestInitials(session.recipient.name)} />
            {initialsProblem && names.get(initialsProblem.fieldId) ? (
              <p className="form-error full" role="alert">
                {fieldProblemText("initials", names.get(initialsProblem.fieldId)!)}
              </p>
            ) : null}
          </div>
        ) : null}
        <Button type="submit" variant="primary">Sign</Button>
      </SignForm>
      <DeclinePanel token={token} />
    </>
  );
}
