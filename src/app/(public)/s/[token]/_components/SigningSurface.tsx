"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { DraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { isFieldDone } from "../_lib/is-field-done";
import { nameUnprintable } from "../_lib/name-unprintable";
import { nextNeededField } from "../_lib/next-needed-field";
import { pictureKind } from "../_lib/picture-kind";
import { primaryAction } from "../_lib/primary-action";
import { progressNoun } from "../_lib/progress-noun";
import { signingProgress } from "../_lib/signing-progress";
import type { FieldGuide, FieldProblemNote, OtherMark, OthersNote, PageSize, SignDocument, SignField, SignatureKind } from "../_lib/signing-model";
import { DeclineDialog } from "./DeclineDialog";
import { FinishLaterDialog } from "./FinishLaterDialog";
import { RemovePictureDialog } from "./RemovePictureDialog";
import { SaveStatus } from "./SaveStatus";
import { SignatureDialog } from "./SignatureDialog";
import { SigningDocuments } from "./SigningDocuments";
import { SigningHeader } from "./SigningHeader";
import { SigningMenu } from "./SigningMenu";
import { SigningProblems } from "./SigningProblems";
import { TextFieldDialog } from "./TextFieldDialog";
import { useDraftSave } from "./use-draft-save";
import { useKeepalive } from "./use-keepalive";
import { useLeaveWarning } from "./use-leave-warning";
import { useOnline } from "./use-online";
import { useSigningAnswers } from "./use-signing-answers";
import { useStickyOffsets } from "./use-sticky-offsets";

type OpenDialog =
  | { type: "image" | "remove"; kind: SignatureKind; fieldId: string }
  | { type: "text"; field: SignField; box: PageSize | null }
  | { type: "decline" }
  | { type: "later" }
  | null;

// The server writes the date. Every other field posts its answer; a signature or initials box posts "on" once applied, and
// the pictures go as signature and initials.
const NOT_IN_FORM = new Set(["DATE_SIGNED"]);

const OTHERS_NOTE_TEXT: Record<OthersNote, string> = {
  filling: "Others are signing too and may still fill in boxes on these documents.",
  unread: "We couldn't show what others filled in. Refresh the page before you sign.",
};

// The signing page's working surface: the header, the problems, the documents, and the one form the answers post from. The form
// is always rendered, so every answer reaches the post whichever document is showing. Dialogs sit beside the form, not inside it.
export function SigningSurface({
  token,
  title,
  from,
  signerName,
  initialsSuggestion,
  documents,
  marks,
  othersNote = null,
  problems,
  focusFieldId,
  frozen,
  draft,
  expiresLabel = null,
  requiresCode = false,
  saved,
}: {
  token: string;
  title: string;
  from: string;
  signerName: string;
  initialsSuggestion: string;
  documents: SignDocument[];
  marks: OtherMark[];
  othersNote?: OthersNote | null;
  problems: FieldProblemNote[];
  focusFieldId: string | null;
  frozen: boolean;
  /** The saved progress; null when it could not be read, and then nothing is saved over it. */
  draft?: DraftAnswers | null;
  expiresLabel?: string | null;
  requiresCode?: boolean;
  /** A staff signer's saved pictures, offered in the signature dialog. */
  saved?: { signature?: string; initials?: string };
}) {
  const allFields = documents.flatMap((doc) => doc.fields);
  const store = useSigningAnswers(token, documents, frozen, draft);
  const { answers } = store;
  const unread = !frozen && draft === null;
  const save = useDraftSave({
    token,
    answers,
    saved: store.saved,
    revision: store.revision,
    enabled: store.ready && !frozen && !unread,
    preview: frozen,
    onProgress: store.noteSave,
  });
  const online = useOnline();
  const allowLeave = useLeaveWarning(save.unsaved);
  useKeepalive(token, !frozen);

  const formRef = useRef<HTMLFormElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  useStickyOffsets(appRef);
  const [activeId, setActiveId] = useState(() => allFields.find((field) => field.id === focusFieldId)?.documentId ?? documents[0]?.id ?? "");
  const [currentId, setCurrentId] = useState<string | null>(focusFieldId);
  const [jump, setJump] = useState<{ id: string; nonce: number } | null>(focusFieldId ? { id: focusFieldId, nonce: 0 } : null);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<FieldProblemNote[]>(problems);

  // Coming back to the page (from the back button, after a post) must not leave the button stuck on "Finishing…", and
  // saving starts again.
  const resumeRef = useRef(save.resume);
  resumeRef.current = save.resume;
  useEffect(() => {
    const reset = () => {
      setSubmitting(false);
      resumeRef.current();
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const progress = signingProgress(allFields, answers);
  const action = primaryAction(progress, currentId);

  function goTo(field: SignField) {
    setActiveId(field.documentId);
    setCurrentId(field.id);
    setJump((previous) => ({ id: field.id, nonce: (previous?.nonce ?? 0) + 1 }));
  }

  // The answers are kept in this tab first, so a reload is meant and raises no warning.
  function reload() {
    store.remember();
    allowLeave();
    window.location.reload();
  }

  // A post that leaves the page (finish or decline): no warning, and no save racing it.
  function leaveForPost() {
    allowLeave();
    save.pause();
  }

  function onPrimary() {
    if (action.kind === "finish") {
      formRef.current?.requestSubmit();
      return;
    }
    const next = nextNeededField(allFields, answers, currentId);
    if (next) goTo(next);
  }

  const guide: FieldGuide | undefined = frozen
    ? undefined
    : {
        ...progress,
        noun: progressNoun(allFields),
        onNext: () => {
          const next = nextNeededField(allFields, answers, currentId);
          if (next) goTo(next);
        },
      };

  // A note on a signature or initials box goes once that box is filled, however it was filled (a restored copy too).
  const shownNotes = notes
    .filter((note) => {
      const field = allFields.find((item) => item.id === note.fieldId);
      return !field || pictureKind(field.type) === null || !isFieldDone(field, answers);
    })
    .map((note) => (note.at ? { ...note, message: nameUnprintable(note.message, answers.fields[note.fieldId] ?? "", note.at) } : note));

  // Any change to an answer drops the problem note on it, so a fixed answer stops being listed.
  function changeField(id: string, value: string) {
    store.setField(id, value);
    setNotes((previous) => previous.filter((note) => note.fieldId !== id));
  }

  // Fills one box, and only that one, with the picture, which becomes the current one of its kind.
  function signBox(kind: SignatureKind, fieldId: string, picture: string) {
    store.signField(kind, fieldId, picture);
    setNotes((previous) => previous.filter((note) => note.fieldId !== fieldId));
  }

  function activate(field: SignField, box: PageSize | null) {
    setCurrentId(field.id);
    const kind = pictureKind(field.type);
    if (kind) {
      // An empty box takes the current picture at once; with none yet, or on a filled box, the dialog opens.
      if (answers[kind] !== "" && !isFieldDone(field, answers)) signBox(kind, field.id, answers[kind]);
      else setDialog({ type: "image", kind, fieldId: field.id });
    } else if (field.type === "CHECKBOX") {
      changeField(field.id, answers.fields[field.id] === "on" ? "" : "on");
    } else if (field.type !== "DATE_SIGNED") {
      setDialog({ type: "text", field, box });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    setError("");
    if (!online) {
      // The header already says there is no connection.
      event.preventDefault();
      return;
    }
    const unsigned = allFields.find((field) => pictureKind(field.type) !== null && !isFieldDone(field, answers));
    if (unsigned) {
      event.preventDefault();
      setError("Sign every signature and initials box before you finish.");
      goTo(unsigned);
      return;
    }
    store.remember();
    leaveForPost();
    setSubmitting(true);
  }

  const hasSignature = allFields.some((field) => field.type === "SIGNATURE");
  const hasInitials = allFields.some((field) => field.type === "INITIALS");

  return (
    <div ref={appRef} className="sgn-app">
      <SigningHeader
        title={title}
        from={from}
        progress={progress}
        noun={progressNoun(allFields)}
        action={action}
        busy={submitting}
        onAction={onPrimary}
        // No reload button: a reload without a connection would only reach the browser's own error page.
        notice={online ? error : "No connection. Your answers are kept in this tab. Connect again to carry on."}
        status={frozen ? undefined : <SaveStatus status={unread ? "reload" : save.status} onRetry={save.retry} onReload={reload} />}
        menu={
          frozen ? undefined : (
            <SigningMenu
              documents={documents.map((doc) => ({ name: doc.name, fileUrl: doc.fileUrl }))}
              onFinishLater={() => setDialog({ type: "later" })}
              onDecline={() => setDialog({ type: "decline" })}
            />
          )
        }
      />
      <SigningProblems
        notes={shownNotes}
        onShow={(fieldId) => {
          const field = allFields.find((item) => item.id === fieldId);
          if (field) goTo(field);
        }}
      />
      {othersNote ? <p className="foot-note">{OTHERS_NOTE_TEXT[othersNote]}</p> : null}
      <SigningDocuments
        documents={documents}
        marks={marks}
        answers={answers}
        activeId={activeId}
        onActive={setActiveId}
        currentId={currentId}
        invalidIds={shownNotes.map((note) => note.fieldId)}
        currentProblem={shownNotes.find((note) => note.fieldId === currentId)?.message}
        guide={guide}
        jump={jump}
        frozen={frozen}
        onActivate={activate}
        onReload={reload}
      />
      <form ref={formRef} method="post" action={"/s/" + encodeURIComponent(token) + "/sign"} noValidate onSubmit={onSubmit}>
        {allFields
          .filter((field) => !NOT_IN_FORM.has(field.type))
          .map((field) => (
            <input key={field.id} type="hidden" name={"field-" + field.id} value={answers.fields[field.id] ?? ""} />
          ))}
        {hasSignature ? <input type="hidden" name="signature" value={answers.signature} /> : null}
        {hasInitials ? <input type="hidden" name="initials" value={answers.initials} /> : null}
      </form>
      {dialog?.type === "image" ? (
        <SignatureDialog
          open
          kind={dialog.kind}
          current={answers[dialog.kind]}
          saved={saved?.[dialog.kind]}
          count={allFields.filter((field) => pictureKind(field.type) === dialog.kind).length}
          filled={answers[dialog.kind] !== "" && answers.fields[dialog.fieldId] === "on"}
          others={allFields.filter((field) => field.id !== dialog.fieldId && pictureKind(field.type) === dialog.kind && isFieldDone(field, answers)).length}
          suggestion={initialsSuggestion}
          problem={shownNotes.find((note) => note.fieldId === dialog.fieldId)?.message}
          onUse={(dataUrl) => {
            signBox(dialog.kind, dialog.fieldId, dataUrl);
            setDialog(null);
          }}
          onClear={() => {
            changeField(dialog.fieldId, "");
            setDialog(null);
          }}
          onRemove={() => setDialog({ ...dialog, type: "remove" })}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.type === "remove" ? (
        <RemovePictureDialog
          kind={dialog.kind}
          onConfirm={() => {
            store.removePicture(
              dialog.kind,
              allFields.filter((field) => pictureKind(field.type) === dialog.kind).map((field) => field.id),
            );
            setDialog(null);
          }}
          // Back to where the signer was.
          onCancel={() => setDialog({ ...dialog, type: "image" })}
        />
      ) : null}
      {dialog?.type === "text" ? (
        <TextFieldDialog
          key={dialog.field.id}
          field={dialog.field}
          value={answers.fields[dialog.field.id] ?? ""}
          prefill={dialog.field.type === "NAME" ? signerName : ""}
          box={dialog.box}
          problem={shownNotes.find((note) => note.fieldId === dialog.field.id)?.message ?? ""}
          onSave={(value) => {
            changeField(dialog.field.id, value);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.type === "later" ? (
        <FinishLaterDialog
          save={unread ? () => Promise.resolve("reload") : save.flush}
          expiresLabel={expiresLabel}
          requiresCode={requiresCode}
          onReload={reload}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.type === "decline" ? <DeclineDialog token={token} onClose={() => setDialog(null)} onSubmitting={leaveForPost} /> : null}
    </div>
  );
}
