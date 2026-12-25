"use client";

import { ResolutionItems } from "@/components/resolutions/ResolutionItems";
import { Card } from "@/components/ui/Card";
import { FieldWarning } from "@/components/ui/FieldWarning";
import { useToast } from "@/components/ui/useToast";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { blankResolution } from "@/lib/live-doc/blank-resolution";
import { followResolutions } from "@/lib/live-doc/follow-resolutions";
import { takeBlankResolution } from "@/lib/live-doc/take-blank-resolution";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { listClauseChoicesAction } from "../../../_shared/actions/list-clause-choices-action";
import type { DocumentAt } from "../_lib/document-at";
import { ownAnswers } from "../_lib/own-answers";
import { setResolutions } from "../_lib/set-resolutions";
import type { OpenedDocument } from "../_lib/setup-types";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import type { WizardState } from "../_lib/wizard-types";

export interface SetupResolutionsCardProps {
  at: DocumentAt;
  one: OpenedDocument;
  latest: () => WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
}

// The resolutions of one document before it is made. They start as its template has them, and a change is for this document of this company, or for all the companies of
// the batch when somebody says so.
export function SetupResolutionsCard({ at, one, latest, change, documents }: SetupResolutionsCardProps) {
  const { toast } = useToast();
  if (!one.resolutions) return null;
  const { problems, takesSubject, leftOut, ...start } = one.resolutions;
  const { own: all, companyIds } = latest();
  const own = ownAnswers(all, at).resolutions;
  // While there is no resolution a blank one stands in the text. Once somebody wrote in it, it is one of the list.
  const listed = own ?? start;
  const blank = listed.items.length === 0 && !one.word ? blankResolution(one.live) : null;
  const list = blank ? { ...listed, items: [blank] } : listed;
  const others = companyIds.filter((id) => id !== at.companyId);
  const read = () => void documents.read(at.companyId);
  const put = (next: ResolutionList, said: string) => {
    const before = own;
    const shown = documents.opened()[at.companyId]?.documents.find(({ templateId }) => templateId === at.templateId) ?? one;
    change((now) => ({ ...now, own: setResolutions(now.own, at, next) }));
    if (blank && next.items.length === 0) documents.rewrite(at, (now) => ({ ...now, live: takeBlankResolution(now.live, now.made) }));
    if (said === "") return;
    read();
    toast(said, {
      key: "resolutions",
      action: {
        label: "Undo",
        onClick: () => {
          // One that was taken out is back with the words it had, and what was written in the others since stays.
          documents.rewrite(at, (now) => ({ ...now, made: shown.made, live: takeBlankResolution(followResolutions(now.live, shown.live), shown.live) }));
          change((now) => ({ ...now, own: setResolutions(now.own, at, before) }));
          read();
        },
      },
    });
  };
  const forAll = () => {
    const before = latest().own;
    change((now) => ({ ...now, own: others.reduce((next, companyId) => setResolutions(next, { ...at, companyId }, own), now.own) }));
    toast("The other companies have these resolutions too.", {
      key: "resolutions",
      action: { label: "Undo", onClick: () => void change((now) => ({ ...now, own: others.reduce((next, companyId) => setResolutions(next, { ...at, companyId }, ownAnswers(before, { ...at, companyId }).resolutions), now.own) })) },
    });
  };
  const card = (
    <Card title="Resolutions" subtitle="Numbered in this order. Change their words in the text.">
      {leftOut.length > 0 ? (
        <FieldWarning>
          {"This template starts with standard clauses, which its Word file cannot take in: " + leftOut.join(", ") + ". Write their wording here, or use the Oakportal version of the template."}
        </FieldWarning>
      ) : null}
      <ResolutionItems list={list} problems={problems} takesSubject={takesSubject} loadClauses={listClauseChoicesAction} onChange={put} />
      {own && others.length > 0 ? (
        <div className="live-links">
          <button type="button" className="live-link" onClick={forAll}>
            Use these for all the companies
          </button>
        </div>
      ) : null}
    </Card>
  );
  // A Word file has no text here: Next blank leads to this card while there are none.
  return one.word ? <div data-live-key={RESOLUTIONS_TEXT_KEY}>{card}</div> : card;
}
