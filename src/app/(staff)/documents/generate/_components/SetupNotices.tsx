"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { changedTemplates } from "../_lib/changed-templates";
import type { DocumentAt } from "../_lib/document-at";
import { documentStops } from "../_lib/document-stops";
import { leaveOutResolutions } from "../_lib/leave-out-resolutions";
import { lostWith } from "../_lib/lost-with";
import { readTemplateAgain } from "../_lib/read-template-again";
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
  const [asking, setAsking] = useState<{ title: string; names: string[]; go: () => void } | null>(null);
  const ask = (title: string, names: string[], go: () => void) => (names.length > 0 ? setAsking({ title, names, go }) : go());
  const readAgain = (templateId: string) => {
    const now = documents.keepWording();
    ask("Read “" + templateName(templateId) + "” again?", lostWith(now, (one) => one.templateId === templateId, nameOf), () => {
      change((batch) => readTemplateAgain(batch, templateId, company.versions[templateId]!));
      documents.forget((one) => one.templateId === templateId);
    });
  };
  const lost = company.documents.find((one) => one.templateId === at.templateId)?.lost ?? false;
  const other = documentStops({ problems: company.problems.filter(({ given }) => !given) }, at.templateId);
  return (
    <>
      {company.problems.filter((problem) => problem.gone).map(({ message }) => (
        <SetupNotice key={message} action="OK" onAction={() => documents.dismiss(at.companyId, message)}>
          {message}
        </SetupNotice>
      ))}
      {changedTemplates(state, { [at.companyId]: company }).map((id) => (
        <SetupNotice key={id} action="Read it again" onAction={() => readAgain(id)}>
          <b>{templateName(id)}</b> was changed in Setup after this batch was started. You still see the text from before, and it is what will be made. Reading it again keeps your answers and starts its section ticks afresh.
        </SetupNotice>
      ))}
      {lost ? (
        <SetupNotice alert action="Start from the new text" onAction={() => ask("Start from the new text?", [nameOf(at)], () => documents.forget((one) => one.companyId === at.companyId && one.templateId === at.templateId))}>
          What you wrote in this document was for another text of its template, so the two could not be joined. You see your own version. Copy what you need, then start from the text as it is now.
        </SetupNotice>
      ) : null}
      {company.problems.filter(({ given, templateId }) => given && templateId === at.templateId).map(({ message }) => (
        <SetupNotice
          key={message}
          alert
          action="Leave them out"
          onAction={() => {
            change((now) => ({ ...now, own: leaveOutResolutions(now.own, at) }));
            void documents.read(at.companyId);
          }}
        >
          {message}
        </SetupNotice>
      ))}
      {other.map((message) => (
        <p key={message} className="form-error full" role="alert">
          {message}
        </p>
      ))}
      <ConfirmDialog
        open={asking !== null}
        title={asking?.title ?? ""}
        confirmLabel="Read again"
        danger
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          asking?.go();
          setAsking(null);
        }}
      >
        <p>What you wrote or formatted yourself in these documents is lost:</p>
        <ul>
          {asking?.names.map((name) => <li key={name}>{name}</li>)}
        </ul>
      </ConfirmDialog>
    </>
  );
}
