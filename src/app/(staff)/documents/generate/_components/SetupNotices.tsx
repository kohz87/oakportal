"use client";

import { useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/useToast";
import { liveSectionNodes } from "@/lib/live-doc/live-section-nodes";
import { joinNames } from "@/lib/labels/join-names";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { changedTemplates } from "../_lib/changed-templates";
import type { DocumentAt } from "../_lib/document-at";
import { documentStops } from "../_lib/document-stops";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { keepAsOwn } from "../_lib/keep-as-own";
import { leaveOutResolutions } from "../_lib/leave-out-resolutions";
import { leaveOutSection } from "../_lib/leave-out-section";
import { lostWith } from "../_lib/lost-with";
import { putInResolutions } from "../_lib/put-in-resolutions";
import { ownAnswers } from "../_lib/own-answers";
import { readTemplateAgain } from "../_lib/read-template-again";
import { setResolutions } from "../_lib/set-resolutions";
import type { OpenedCompany } from "../_lib/setup-types";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import type { WizardState } from "../_lib/wizard-types";
import { SetupNotice } from "./SetupNotice";

export interface SetupNoticesProps {
  at: DocumentAt;
  company: OpenedCompany;
  state: WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
  nameOf: (at: DocumentAt) => string;
  templateName: (id: string) => string;
}

// What happened to these documents that nobody on this page did, above them: somebody who was chosen is gone, a template was saved in Setup, wording that does not
// fit its text any more, resolutions its template can't take, and what stands in the way with no box to say it under. Reading a text again asks first when somebody's wording would go.
export function SetupNotices({ at, company, state, change, documents, nameOf, templateName }: SetupNoticesProps) {
  const { toast } = useToast();
  const [asking, setAsking] = useState<{ title: string; confirm: string; text: ReactNode; go: () => void } | null>(null);
  const ask = (title: string, names: string[], go: () => void) => {
    if (names.length === 0) return go();
    const text = (
      <>
        <p>What you wrote or formatted yourself in these documents is lost:</p>
        <ul>
          {names.map((name) => <li key={name}>{name}</li>)}
        </ul>
      </>
    );
    setAsking({ title, confirm: "Read again", text, go });
  };
  const readAgain = (templateId: string) => {
    const now = documents.keepWording();
    ask("Read “" + templateName(templateId) + "” again?", lostWith(now, (one) => one.templateId === templateId, nameOf), () => {
      change((batch) => readTemplateAgain(batch, templateId, company.versions[templateId]!));
      documents.forget((one) => one.templateId === templateId);
    });
  };
  const shown = company.documents.find((one) => one.templateId === at.templateId);
  const lost = shown?.lost ?? false;
  const bad = shown?.unprintable ?? [];
  const changed = changedTemplates(state, { [at.companyId]: company });
  // The text it was started with can't be made: the newer one is the way on, said and offered in one message.
  const isStuck = (id: string) => id === at.templateId && changed.includes(id) && company.problems.some(({ text, templateId }) => text && templateId === id);
  const other = documentStops({ problems: company.problems.filter(({ given, sectionId, text }) => !given && !sectionId && !(text && isStuck(at.templateId))) }, at.templateId);
  const again = (next: (now: WizardState) => WizardState) => {
    change(next);
    void documents.read(at.companyId);
  };
  const putIn = shown && !shown.word ? putInResolutions(state, at, shown.live) : null;
  // The resolutions leave the answers only as sections of the document: when that fails they are given as before, and still stop it.
  const put = async ({ added, order }: NonNullable<typeof putIn>) => {
    const { own } = state;
    change((now) => ({ ...now, own: leaveOutResolutions(now.own, at) }));
    // No step for Undo: it could take the sections out, but not give the resolutions back.
    const problem = await documents.add(at, added, order, false);
    if (problem) again((now) => ({ ...now, own }));
    toast(problem ?? "They are in the list of sections. Remove takes one out.", { key: "live-document" });
  };
  // One given with the resolutions is switched off among them; any other section leaves the document, or its switch goes.
  const leaveOut = (sectionId: string) =>
    again((now) => {
      const given = shown?.resolutions;
      if (!isResolutionSection(sectionId) || !given) return leaveOutSection(now, at, sectionId);
      const items = (ownAnswers(now.own, at).resolutions?.items ?? given.items).map((item) => ("res-" + item.id === sectionId ? { ...item, on: false as const } : item));
      return { ...now, own: setResolutions(now.own, at, { subject: given.subject, items }) };
    });
  return (
    <>
      {company.problems.filter((problem) => problem.gone).map(({ message }) => (
        <SetupNotice key={message} action="OK" onAction={() => documents.dismiss(at.companyId, message)}>
          {message}
        </SetupNotice>
      ))}
      {changed.filter(isStuck).map((id) => (
        <SetupNotice key={id} alert action="Use the template as it is now" onAction={() => readAgain(id)}>
          <b>{templateName(id)}</b> was changed in Setup after this batch was started, and no document can be made from the text from before. Your answers and the people you picked stay.
        </SetupNotice>
      ))}
      {changed.filter((id) => !isStuck(id)).map((id) => (
        <SetupNotice key={id} action="Read it again" onAction={() => readAgain(id)}>
          <b>{templateName(id)}</b> was changed in Setup after this batch was started. You still see the text from before, and it is what will be made. Reading it again keeps your answers and switches its sections as it says.
        </SetupNotice>
      ))}
      {lost ? (
        <SetupNotice alert action="Start from the new text" onAction={() => ask("Start from the new text?", [nameOf(at)], () => documents.forget((one) => one.companyId === at.companyId && one.templateId === at.templateId))}>
          {bad.length > 0
            ? "You wrote in " + joinNames(bad.map((name) => "“" + name + "”")) + ", beside a place that can't be printed, so it could not be joined with the text its template has now."
            : "What you wrote in this document was for another text of its template, so the two could not be joined."}{" "}
          You see your own version. Copy what you need, then start from the text as it is now.
        </SetupNotice>
      ) : null}
      {company.problems.filter(({ given, templateId }) => given && templateId === at.templateId).map(({ message }) => (
        <SetupNotice
          key={message}
          alert
          action="Leave them out"
          first={putIn ? { action: "Put them in", onAction: () => void put(putIn) } : null}
          onAction={() => again((now) => ({ ...now, own: leaveOutResolutions(now.own, at) }))}
        >
          {message}
        </SetupNotice>
      ))}
      {company.problems.filter(({ sectionId, templateId, gone }) => sectionId && !gone && templateId === at.templateId).map(({ message, sectionId }) => {
        // Its words in this document are kept while it is missing, and go only when somebody says so.
        const piece = shown?.aside.find(({ state: { sectionOrder } }) => sectionOrder[0] === sectionId);
        const name = piece && sectionLabel(liveSectionNodes(piece)[0]!.attrs.title);
        const own = piece ? keepAsOwn(state, at, piece) : null;
        const go = () => leaveOut(sectionId!);
        return (
          <SetupNotice
            key={message}
            alert
            action="Leave it out"
            first={own ? { action: "Keep my words", onAction: () => again((now) => keepAsOwn(now, at, piece!) ?? now) } : null}
            onAction={() => (piece ? setAsking({ title: "Leave out “" + name + "”?", confirm: "Leave it out", text: <p>What this document says in it, with anything you wrote there, is lost.</p>, go }) : go())}
          >
            {message}
            {piece ? " What this document said in it is kept, and comes back with it." + (own ? " Or keep it here as a section of this document alone." : "") : null}
          </SetupNotice>
        );
      })}
      {other.map((message) => (
        <p key={message} className="form-error full" role="alert">
          {message}
        </p>
      ))}
      <ConfirmDialog
        open={asking !== null}
        title={asking?.title ?? ""}
        confirmLabel={asking?.confirm ?? ""}
        danger
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          asking?.go();
          setAsking(null);
        }}
      >
        {asking?.text}
      </ConfirmDialog>
    </>
  );
}
