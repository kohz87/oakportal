import { countNoun } from "@/lib/labels/count-noun";
import { joinNames } from "@/lib/labels/join-names";
import type { BatchStop } from "./batch-stop";
import { changedTemplates } from "./changed-templates";
import type { DocumentAt } from "./document-at";
import { documentOfKey } from "./document-of-key";
import { LOST_CONTACT } from "./lost-contact-text";
import { movedMessage } from "./moved-message";
import { READING_CHANGED } from "./reading-changed-text";
import { setupBlockers } from "./setup-blockers";
import type { SetupDocuments } from "./use-setup-documents";
import type { WizardState } from "./wizard-types";

/** Why the batch was not started, and whether that is over: then the page says it no more. */
export type BatchAnswer = { stop: BatchStop; isSettled: () => boolean };

export interface CheckBatchOptions {
  latest: () => WizardState;
  documents: Pick<SetupDocuments, "opened" | "drawn" | "drew" | "read" | "isCurrent" | "hasFailed" | "readings" | "viewOf">;
  /** The document on the screen. */
  at: DocumentAt | null;
  companyName: (id: string) => string;
  templateName: (id: string) => string;
  onShow: (at: DocumentAt) => void;
}

// How often a reading that was overtaken is done again.
const TIMES = 5;

// What has to be looked at before the documents are made, or null when they may be. The records are read again for every company somebody saw something of, and for one the page knows nothing sure about; the
// others are made from the records as they are at that moment. What somebody else changed since it was on the screen stops the batch once, with all documents it is in. Blanks do not stop it.
export async function checkBatch({ latest, documents, at, companyName, templateName, onShow }: CheckBatchOptions): Promise<BatchAnswer | null> {
  const blockers = () => setupBlockers(latest(), documents.opened(), { company: companyName, template: templateName });
  try {
    const seen = changedTemplates(latest(), documents.opened());
    const drawn = documents.drawn();
    const looked = new Set([...Object.keys(drawn).map((name) => documentOfKey(name).companyId), ...Object.keys(latest().seen)]);
    const waiting = new Set(blockers().map(({ to }) => to?.companyId));
    for (const companyId of latest().companyIds) {
      if (!looked.has(companyId) && !waiting.has(companyId) && companyId !== at?.companyId && documents.isCurrent(companyId)) continue;
      let problem = await documents.read(companyId);
      for (let times = 1; problem === READING_CHANGED && times < TIMES; times++) problem = await documents.read(companyId);
      if (problem === null) continue;
      const last = documents.readings();
      const to = { companyId, templateId: at?.templateId ?? latest().templateIds[0]! };
      return { stop: { text: companyName(companyId) + ": " + problem, short: companyName(companyId) + " could not be checked", to }, isSettled: () => documents.readings() > last && !documents.hasFailed(companyId) };
    }
    const [first] = blockers();
    if (first) return { stop: first, isSettled: () => !blockers().some(({ text }) => text === first.text) };
    const state = latest();
    const changed = changedTemplates(state, documents.opened()).filter((id) => !seen.includes(id));
    if (changed.length > 0)
      return {
        stop: { text: joinNames(changed.map(templateName)) + " changed in Setup just now. Read it again above the document, or press Generate once more to use the text you see.", short: changed.length === 1 ? templateName(changed[0]!) + " changed in Setup" : countNoun(changed.length, "template") + " changed in Setup", to: null },
        isSettled: () => !changedTemplates(latest(), documents.opened()).some((id) => changed.includes(id)),
      };
    const moved = state.companyIds.flatMap((companyId) => state.templateIds.flatMap((templateId) => {
      const { view, what } = documents.viewOf({ companyId, templateId }, drawn);
      return view === "moved" ? [{ to: { companyId, templateId }, what }] : [];
    }));
    if (moved.length === 0) return null;
    const [{ to }] = moved as [(typeof moved)[number]];
    onShow(to);
    // Told now: the next press takes them as they are, unless they change again.
    for (const { to: one } of moved) {
      const company = documents.opened()[one.companyId]!;
      documents.drew(one, company.documents.find(({ templateId }) => templateId === one.templateId)!, company.stamp);
    }
    const text = movedMessage([...new Set(moved.flatMap(({ what }) => what))], ...moved.map(({ to: one }) => templateName(one.templateId) + " for " + companyName(one.companyId)));
    const short = moved.length === 1 ? templateName(to.templateId) + " changed: look again" : countNoun(moved.length, "document") + " changed: look again";
    // It asks for a look, so it stands until something is changed or Generate is pressed again (useToldStop).
    return { stop: { text, short, to }, isSettled: () => false };
  } catch {
    // Said until the server answers again.
    const since = documents.readings();
    return { stop: { text: LOST_CONTACT, short: "No connection: try again", to: null }, isSettled: () => documents.readings() > since };
  }
}
