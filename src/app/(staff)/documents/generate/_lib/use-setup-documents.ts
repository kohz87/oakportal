"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { liveEditorJson } from "@/components/editor/live-editor-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { openSetupDocumentsAction } from "../actions/open-setup-documents-action";
import type { PickedAnswer } from "./answer-from-values";
import type { DocumentAt } from "./document-at";
import { documentAtKey } from "./document-at-key";
import { dropSectionTicks } from "./drop-section-ticks";
import { documentView, type DocumentView, type DrawnDocument } from "./document-view";
import { keepChange } from "./keep-change";
import { keepSettled } from "./keep-settled";
import { keptWording } from "./kept-wording";
import { layWording } from "./lay-wording";
import { ownAnswers } from "./own-answers";
import { pickedValues } from "./picked-values";
import { setOwnDocument } from "./set-own-document";
import { setupInput } from "./setup-input";
import type { OpenedCompany, OpenedDocument } from "./setup-types";
import { useLatest } from "./use-latest";
import type { WizardState } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection and try again. What you typed is still here.";
const CHANGED = "Something changed while the documents were read. Try again.";
// How long the typing has to rest before the documents are read again.
const REST_MS = 600;

/** The documents that were on the screen, as they were there last, by company and template. */
export type DrawnDocuments = Readonly<Record<string, DrawnDocument>>;

export interface SetupDocumentsOptions {
  state: WizardState;
  latest: () => WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  /** The shared questions the chosen templates ask. */
  keys: readonly string[];
  /** The company whose documents are on the screen; null while none are. */
  companyId: string | null;
  /** The answers the server filled in itself: they are nobody's change. */
  onSettled: (before: WizardState, after: WizardState) => void;
}

// The documents of a batch before they are made. One company's are read at a time, when it is shown, and again when its answers changed; what somebody
// wrote in them is laid over each new reading. Everything is kept in memory while the page is open.
export function useSetupDocuments({ state, latest, change, keys, companyId, onSettled }: SetupDocumentsOptions) {
  const { value: companies, latest: opened, change: setOpened } = useLatest<Record<string, OpenedCompany>>(() => ({}));
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ companyId: string; stamp: string; error: string } | null>(null);
  const tickets = useRef(0);
  // The desk that shows a document takes a new reading at once, before the next letter is typed.
  const screen = useRef<{ at: DocumentAt; show: (live: LiveDocument, step?: boolean) => void } | null>(null);
  // The sections somebody is adding: the next reading brings them, as one step of theirs.
  const joining = useRef<{ at: DocumentAt; ids: string[] } | null>(null);
  const onScreen = useRef<DrawnDocuments>({});
  const [, setCount] = useState(0);
  const picks = useRef<Record<string, PickedAnswer[]>>({});
  const settled = useRef(onSettled);
  const asked = useRef(keys);
  useEffect(() => {
    settled.current = onSettled;
    asked.current = keys;
  });
  // A template that was read again may ask a question the page did not know when it opened.
  const keysNow = useCallback(() => [...new Set([...asked.current, ...Object.values(opened()).flatMap(({ specs }) => splitCompanyQuestions(specs).shared.map((spec) => spec.key))])].sort(), [opened]);
  const stampOf = useCallback((now: WizardState, id: string) => JSON.stringify(setupInput(now, id, keysNow())), [keysNow]);

  // The desk has this document on the screen. Only what it says here counts as seen (docs/INVARIANTS.md).
  const drew = useCallback((at: DocumentAt, one: OpenedDocument, stamp: string) => {
    const first = !Object.hasOwn(onScreen.current, documentAtKey(at));
    onScreen.current = { ...onScreen.current, [documentAtKey(at)]: { one, stamp } };
    if (first) setCount((count) => count + 1);
  }, []);
  const drawn = useCallback(() => onScreen.current, []);
  // What was seen of a document that was read, of those on the screen until now, or until before.
  const viewOf = useCallback((at: DocumentAt, before: DrawnDocuments = onScreen.current): DocumentView => {
    const company = opened()[at.companyId];
    const one = company?.documents.find(({ templateId }) => templateId === at.templateId);
    return one ? documentView(before[documentAtKey(at)], { one, stamp: company!.stamp }) : { view: "new", what: [] };
  }, [opened]);

  // Reads one company's documents. Null once the page holds them as the answers are now; else why not, in words.
  const read = useCallback(
    async (id: string): Promise<string | null> => {
      const ticket = ++tickets.current;
      const sent = keysNow();
      const input = setupInput(latest(), id, sent);
      const stamp = JSON.stringify(input);
      setLoading(id);
      const result = await openSetupDocumentsAction(input).catch(() => null);
      if (ticket === tickets.current) setLoading(null);
      if (stamp !== stampOf(latest(), id)) return CHANGED;
      if (!result?.ok) {
        const error = result?.error ?? LOST_CONTACT;
        setFailed({ companyId: id, stamp, error });
        return error;
      }
      const joined = joining.current?.at.companyId === id ? joining.current : null;
      if (joined) {
        const order = result.opened.documents.find(({ templateId }) => templateId === joined.at.templateId)?.live.state.sectionOrder ?? [];
        // It is not in the document, so nothing of this reading counts: whoever added it is told why.
        if (joined.ids.some((one) => !order.includes(one))) return result.opened.problems.find(({ sectionId, templateId }) => templateId === joined.at.templateId && sectionId !== undefined && joined.ids.includes(sectionId))?.message ?? "This could not be added. Try again.";
        joining.current = null;
      }
      setFailed(null);
      const { documents, settled: answers, problems, ...rest } = result.opened;
      const before = latest();
      const was = opened()[id];
      const next = documents.map((one) => layWording({ ...one, live: liveEditorJson(one.live) }, was?.documents.find((known) => known.templateId === one.templateId), before.wording[id]?.[one.templateId]));
      // The versions first seen are the ones the batch is made from, until somebody reads a template again.
      const after = change((now) => {
        const kept = problems.reduce((state, { templateId, dropped }) => (templateId && dropped ? dropSectionTicks(state, { companyId: id, templateId }, dropped) : state), keepSettled(now, id, answers));
        return { ...kept, versions: { ...Object.fromEntries(now.templateIds.flatMap((one) => (rest.versions[one] === undefined ? [] : [[one, rest.versions[one]]]))), ...now.versions } };
      });
      settled.current(before, after);
      const { questions } = splitCompanyQuestions(rest.specs);
      picks.current[id] = [...(picks.current[id] ?? []), ...next.flatMap((one) => pickedValues(one.made.state, questions, after, { companyId: id, templateId: one.templateId }))].slice(-400);
      // A company nobody spoke of again keeps what was told about it until it is read for another reason.
      setOpened((all) => ({ ...all, [id]: { ...rest, problems: [...(was?.problems.filter((one) => one.gone) ?? []), ...problems].filter((one, i, list) => list.findIndex((other) => other.message === one.message) === i), stamp: "", documents: next } }));
      // An answer the page holds to a question it only learns of now, from a clause, was not sent: it is left out here, so that the documents are read again with it.
      const told = keysNow().filter((key) => sent.includes(key) || !before.masterValues[key]);
      setOpened((all) => ({ ...all, [id]: { ...all[id]!, stamp: JSON.stringify(setupInput(after, id, told)) } }));
      if (screen.current?.at.companyId === id) {
        const shown = next.find((one) => one.templateId === screen.current!.at.templateId);
        if (shown) screen.current.show(shown.live, joined?.at.templateId === shown.templateId);
      }
      return null;
    },
    [latest, change, opened, setOpened, stampOf, keysNow],
  );

  // Puts new sections in one document, in this order of all its sections. Null once they are there; else why not, and the document is as it was.
  const add = useCallback(
    async (at: DocumentAt, added: readonly AddedSection[], order: readonly string[]): Promise<string | null> => {
      const ids = added.map((one) => one.id);
      const was = ownAnswers(latest().own, at).sections;
      change((now) => {
        const mine = ownAnswers(now.own, at);
        return { ...now, own: setOwnDocument(now.own, at, { ...mine, sections: { order: [...order], added: [...(mine.sections?.added ?? []), ...added] } }) };
      });
      const mine = { at, ids };
      joining.current = mine;
      let problem = await read(at.companyId);
      // Somebody typed meanwhile, or the page read them by itself.
      for (let times = 0; problem === CHANGED && joining.current === mine && times < 5; times++) problem = await read(at.companyId);
      if (joining.current !== mine) return null;
      joining.current = null;
      if (problem === null) return null;
      change((now) => {
        const { sections = { order: [], added: [] }, ...rest } = ownAnswers(now.own, at);
        // Moved meanwhile: that stays.
        const kept = sections.order.join() === order.join() ? was : { order: sections.order.filter((id) => !ids.includes(id)), added: sections.added.filter(({ id }) => !ids.includes(id)) };
        return { ...now, own: setOwnDocument(now.own, at, kept ? { ...rest, sections: kept } : rest) };
      });
      return problem;
    },
    [latest, change, read],
  );

  const stamp = companyId === null ? null : stampOf(state, companyId);
  const known = companyId === null ? undefined : companies[companyId];
  const stale = stamp !== null && known?.stamp !== stamp;
  const refused = failed !== null && failed.companyId === companyId && failed.stamp === stamp;
  useEffect(() => {
    if (companyId === null || !stale || refused) return;
    const timer = setTimeout(() => void read(companyId), opened()[companyId] ? REST_MS : 0);
    return () => clearTimeout(timer);
  }, [companyId, stamp, stale, refused, read, opened]);

  // Somebody changed the document on the screen: its answers and its words are its own.
  const edit = useCallback(
    (at: DocumentAt, before: LiveState, live: LiveDocument) => {
      const company = opened()[at.companyId];
      if (!company) return;
      setOpened((all) => ({ ...all, [at.companyId]: { ...company, documents: company.documents.map((one) => (one.templateId === at.templateId ? { ...one, live } : one)) } }));
      if (before === live.state) return;
      const { shared, questions } = splitCompanyQuestions(company.specs);
      change((now) => keepChange(now, at, before, live.state, { shared, questions, lists: company.lists, picks: picks.current[at.companyId] ?? [] }));
    },
    [opened, setOpened, change],
  );
  const picked = useCallback((id: string, pick: PickedAnswer) => {
    picks.current[id] = [...(picks.current[id] ?? []), pick];
  }, []);

  // What somebody wrote is copied to the batch, from where it is saved. Comparing whole documents at each letter would be slow, so it is done when the typing rests, and by
  // whoever needs it now.
  const keepWording = useCallback(() => change((now) => keptWording(now, opened())), [change, opened]);
  useEffect(() => {
    if (Object.keys(companies).length === 0) return;
    const timer = setTimeout(keepWording, REST_MS);
    return () => clearTimeout(timer);
  }, [companies, keepWording]);

  // Leaves out the documents of these templates and companies, with their wording: the next reading starts from the template.
  const forget = useCallback((drop: (at: DocumentAt) => boolean) => {
    onScreen.current = Object.fromEntries(Object.entries(onScreen.current).filter(([name]) => !drop({ companyId: name.split("|")[0]!, templateId: name.split("|")[1]! })));
    setOpened((all) => Object.fromEntries(Object.entries(all).map(([id, one]) => [id, { ...one, stamp: "", documents: one.documents.filter(({ templateId }) => !drop({ companyId: id, templateId })) }])));
    change((now) => ({
      ...now,
      wording: Object.fromEntries(Object.entries(now.wording).flatMap(([id, list]) => {
        const kept = Object.entries(list).filter(([templateId]) => !drop({ companyId: id, templateId }));
        return kept.length > 0 ? [[id, Object.fromEntries(kept)]] : [];
      })),
    }));
  }, [change, setOpened]);
  const dismiss = useCallback((id: string, message: string) => setOpened((all) => ({ ...all, [id]: { ...all[id]!, problems: all[id]!.problems.filter((one) => one.message !== message) } })), [setOpened]);

  const isCurrent = useCallback((id: string) => opened()[id]?.stamp === stampOf(latest(), id), [opened, latest, stampOf]);
  return useMemo(
    () => ({ companies, opened, loading, error: refused ? failed!.error : null, stale, read, add, edit, picked, keepWording, forget, dismiss, isCurrent, keysNow, screen, drew, drawn, viewOf, retry: () => setFailed(null) }),
    [companies, opened, loading, refused, failed, stale, read, add, edit, picked, keepWording, forget, dismiss, isCurrent, keysNow, drew, drawn, viewOf],
  );
}

export type SetupDocuments = ReturnType<typeof useSetupDocuments>;
