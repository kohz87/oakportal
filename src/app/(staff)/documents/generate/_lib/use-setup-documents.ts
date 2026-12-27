"use client";

import { ownValue } from "@/lib/own-value";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { openSetupDocumentsAction } from "../actions/open-setup-documents-action";
import type { PickedAnswer } from "./answer-from-values";
import type { DocumentAt } from "./document-at";
import { documentAtKey } from "./document-at-key";
import { documentOfKey } from "./document-of-key";
import { documentTrace } from "./document-trace";
import { documentView, type DocumentView, type DrawnDocument } from "./document-view";
import { isMovedSince } from "./is-moved-since";
import { keepChange } from "./keep-change";
import { keptWording } from "./kept-wording";
import { ownAnswers } from "./own-answers";
import { pickedValues } from "./picked-values";
import { putAdded } from "./put-added";
import { READING_CHANGED } from "./reading-changed-text";
import { setOwnDocument } from "./set-own-document";
import { setupInput } from "./setup-input";
import { takeReading } from "./take-reading";
import type { OpenedCompany, OpenedDocument } from "./setup-types";
import { useLatest } from "./use-latest";
import { whyNotAdded } from "./why-not-added";
import { withoutKey } from "./without-key";
import type { WizardState } from "./wizard-types";
import { withSeen } from "./with-seen";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection and try again. What you typed is still here.";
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

// The documents of a batch before they are made. One company's are read at a time, each time it is shown, and again when its answers changed; what somebody
// wrote in them is laid over each new reading. Everything is kept in memory while the page is open.
export function useSetupDocuments({ state, latest, change, keys, companyId, onSettled }: SetupDocumentsOptions) {
  const { value: companies, latest: opened, change: setOpened } = useLatest<Record<string, OpenedCompany>>(() => ({}));
  const [loading, setLoading] = useState<string | null>(null);
  // Why the last reading of a company failed, and with which answers (stamp). ahead: nobody waited for it, so it is tried again once its documents are to be shown.
  const { value: failed, latest: failures, change: setFailed } = useLatest<Record<string, { stamp: string; error: string; ahead: boolean }>>(() => ({}));
  const tickets = useRef(0);
  // How many readings the page took: whoever was told that one failed sees by it that another did not.
  const taken = useRef(0);
  // The desk that shows a document takes a new reading at once, before the next letter is typed.
  const screen = useRef<{ at: DocumentAt; show: (live: LiveDocument, step?: boolean) => void } | null>(null);
  // The sections somebody is adding: the next reading brings them, as one step of theirs.
  const joining = useRef<{ at: DocumentAt; ids: string[]; canUndo: boolean } | null>(null);
  const onScreen = useRef<DrawnDocuments>({});
  // How often a document came on the screen as nobody saw it before: that is saved too.
  const [looks, setLooks] = useState(0);
  const picks = useRef<Record<string, PickedAnswer[]>>({});
  const settled = useRef(onSettled);
  const asked = useRef(keys);
  const looking = useRef(companyId);
  useEffect(() => {
    settled.current = onSettled;
    asked.current = keys;
    looking.current = companyId;
  });
  // A template that was read again may ask a question the page did not know when it opened.
  const keysNow = useCallback(() => [...new Set([...asked.current, ...Object.values(opened()).flatMap((company) => [company, ...company.documents]).flatMap(({ specs }) => splitCompanyQuestions(specs).shared.map((spec) => spec.key))])].sort(), [opened]);
  const stampOf = useCallback((now: WizardState, id: string) => JSON.stringify(setupInput(now, id, keysNow())), [keysNow]);

  // The desk has this document on the screen. Only what it says here counts as seen (docs/INVARIANTS.md).
  const drew = useCallback((at: DocumentAt, one: OpenedDocument, stamp: string) => {
    const before = ownValue(onScreen.current, documentAtKey(at));
    onScreen.current = { ...onScreen.current, [documentAtKey(at)]: { one, stamp } };
    // Typing alone is saved by itself, and leaves what was read (made) as it is.
    if (before?.one.made !== one.made) setLooks((count) => count + 1);
  }, []);
  const drawn = useCallback(() => onScreen.current, []);
  // What was seen of a document that was read, of those on the screen until now, or until before; of one that was not, what its draft remembers.
  const viewOf = useCallback((at: DocumentAt, before: DrawnDocuments = onScreen.current): DocumentView => {
    const company = opened()[at.companyId];
    const one = company?.documents.find(({ templateId }) => templateId === at.templateId);
    if (!one) return { view: "new", what: [] };
    const drawn = before[documentAtKey(at)];
    const trace = drawn ? undefined : ownValue(ownValue(latest().seen, at.companyId), at.templateId);
    if (trace !== undefined) return { view: isMovedSince(trace, documentTrace(one)) ? "moved" : "seen", what: [] };
    return documentView(drawn, { one, stamp: company!.stamp });
  }, [opened, latest]);

  // Reads one company's documents, or ahead, before somebody waits for them. Null once the page holds them as the answers are now; else why not, in words.
  const read = useCallback(
    async (id: string, isEarly = false): Promise<string | null> => {
      const ahead = isEarly || looking.current !== id;
      const ticket = ++tickets.current;
      const sent = keysNow();
      const input = setupInput(latest(), id, sent);
      const stamp = JSON.stringify(input);
      setLoading(id);
      const result = await openSetupDocumentsAction(input).catch(() => null);
      if (ticket === tickets.current) setLoading(null);
      if (stamp !== stampOf(latest(), id)) return READING_CHANGED;
      if (!result?.ok) {
        const error = result?.error ?? LOST_CONTACT;
        setFailed((all) => ({ ...all, [id]: { stamp, error, ahead } }));
        return error;
      }
      const joined = joining.current?.at.companyId === id ? joining.current : null;
      if (joined) {
        // It is not in the document, so nothing of this reading counts: whoever added it is told why.
        const why = whyNotAdded(result.opened, opened()[id], joined);
        if (why) return why;
        joining.current = null;
      }
      setFailed((all) => withoutKey(all, id));
      const { specs, source, lists, everyone, versions, agreements } = result.opened;
      const before = latest();
      const was = opened()[id];
      const { state: settledNow, documents: next, problems, defaults } = takeReading(before, was, id, result.opened);
      const after = change(() => settledNow);
      settled.current(before, after);
      picks.current[id] = [...(picks.current[id] ?? []), ...next.flatMap((one) => pickedValues(one.made.state, splitCompanyQuestions(one.specs).questions, after, { companyId: id, templateId: one.templateId }, defaults.companyAnswers))].slice(-400);
      setOpened((all) => ({ ...all, [id]: { specs, source, lists, everyone, versions, agreements, problems, defaults, stamp: "", documents: next, ahead: ahead && all[id]?.ahead !== false } }));
      taken.current += 1;
      // An answer the page holds to a question it only learns of now, from a clause, was not sent: it is left out here, so that the documents are read again with it.
      const told = keysNow().filter((key) => sent.includes(key) || !ownValue(before.masterValues, key));
      setOpened((all) => ({ ...all, [id]: { ...all[id]!, stamp: JSON.stringify(setupInput(after, id, told)) } }));
      if (screen.current?.at.companyId === id) {
        const shown = next.find((one) => one.templateId === screen.current!.at.templateId);
        if (shown) screen.current.show(shown.live, joined?.canUndo && joined.at.templateId === shown.templateId);
      }
      return null;
    },
    [latest, change, opened, setOpened, setFailed, stampOf, keysNow],
  );

  // Puts new sections in one document, in this order of all its sections; canUndo: as a step Undo takes back. Null once they are there; else why not, and the document is as it was.
  const add = useCallback(
    async (at: DocumentAt, added: readonly AddedSection[], order: readonly string[], canUndo = true): Promise<string | null> => {
      const ids = added.map((one) => one.id);
      const was = ownAnswers(latest().own, at).sections;
      const shown = opened()[at.companyId]?.documents.find((one) => one.templateId === at.templateId);
      const here = shown ? baseSectionIds(shown.live.state) : [];
      const wanted = ownAnswers(change((now) => putAdded(now, at, added, order, here)).own, at).sections!.order;
      const mine = { at, ids, canUndo };
      joining.current = mine;
      let problem = await read(at.companyId);
      // Somebody typed meanwhile, or the page read them by itself.
      for (let times = 0; problem === READING_CHANGED && joining.current === mine && times < 5; times++) problem = await read(at.companyId);
      if (joining.current !== mine) return null;
      joining.current = null;
      if (problem === null) return null;
      change((now) => {
        const { sections = { order: [], added: [] }, ...rest } = ownAnswers(now.own, at);
        // Moved meanwhile: that stays.
        const kept = sections.order.join() === wanted.join() ? was : { order: sections.order.filter((id) => !ids.includes(id)), added: sections.added.filter(({ id }) => !ids.includes(id)) };
        return { ...now, own: setOwnDocument(now.own, at, kept ? { ...rest, sections: kept } : rest) };
      });
      return problem;
    },
    [latest, change, read, opened],
  );

  const stamp = companyId === null ? null : stampOf(state, companyId);
  const known = companyId === null ? undefined : companies[companyId];
  // One that was only read ahead is read once more before it is shown: its records may be others by now.
  const stale = stamp !== null && (known?.stamp !== stamp || known.ahead === true);
  const refused = companyId !== null && failed[companyId]?.stamp === stamp && !failed[companyId].ahead;
  useEffect(() => {
    if (companyId === null || !stale || refused) return;
    const timer = setTimeout(() => void read(companyId), opened()[companyId]?.ahead === false ? REST_MS : 0);
    return () => clearTimeout(timer);
  }, [companyId, stamp, stale, refused, read, opened]);

  // A company that comes back to the screen is read again too, behind what it shows.
  useEffect(() => {
    if (companyId !== null && opened()[companyId]?.ahead === false && opened()[companyId]!.stamp === stampOf(latest(), companyId)) void read(companyId);
  }, [companyId, opened, latest, stampOf, read]);

  // Somebody changed the document on the screen: its answers and its words are its own.
  const edit = useCallback(
    (at: DocumentAt, before: LiveState, live: LiveDocument) => {
      const company = opened()[at.companyId];
      if (!company) return;
      setOpened((all) => ({ ...all, [at.companyId]: { ...company, documents: company.documents.map((one) => (one.templateId === at.templateId ? { ...one, live } : one)) } }));
      if (before === live.state) return;
      const mine = company.documents.find((one) => one.templateId === at.templateId);
      const { shared, questions } = splitCompanyQuestions(mine?.specs ?? company.specs);
      change((now) => keepChange(now, at, before, live.state, { shared, questions, lists: company.lists, picks: picks.current[at.companyId] ?? [], defaults: company.defaults, agreementId: mine?.agreementId, agreed: mine?.agreed }));
    },
    [opened, setOpened, change],
  );
  const picked = useCallback((id: string, pick: PickedAnswer) => {
    picks.current[id] = [...(picks.current[id] ?? []), pick];
  }, []);

  // What somebody wrote is copied to the batch, from where it is saved, with which documents they saw. Comparing whole documents at each letter would be slow, so it is done when the typing rests, and by
  // whoever needs it now.
  const keepWording = useCallback(() => change((now) => withSeen(keptWording(now, opened()), onScreen.current)), [change, opened]);
  useEffect(() => {
    if (Object.keys(companies).length === 0) return;
    const timer = setTimeout(keepWording, REST_MS);
    return () => clearTimeout(timer);
  }, [companies, looks, keepWording]);

  // Leaves out the documents of these templates and companies, with their wording: the next reading starts from the template.
  const forget = useCallback((drop: (at: DocumentAt) => boolean) => {
    onScreen.current = Object.fromEntries(Object.entries(onScreen.current).filter(([name]) => !drop(documentOfKey(name))));
    setOpened((all) => Object.fromEntries(Object.entries(all).map(([id, one]) => [id, { ...one, stamp: "", documents: one.documents.filter(({ templateId }) => !drop({ companyId: id, templateId })) }])));
    change((now) => ({
      ...now,
      seen: Object.fromEntries(Object.entries(now.seen).map(([id, list]) => [id, Object.fromEntries(Object.entries(list).filter(([templateId]) => !drop({ companyId: id, templateId })))])),
      wording: Object.fromEntries(Object.entries(now.wording).flatMap(([id, list]) => {
        const kept = Object.entries(list).filter(([templateId]) => !drop({ companyId: id, templateId }));
        return kept.length > 0 ? [[id, Object.fromEntries(kept)]] : [];
      })),
    }));
  }, [change, setOpened]);
  const dismiss = useCallback((id: string, message: string) => setOpened((all) => ({ ...all, [id]: { ...all[id]!, problems: all[id]!.problems.filter((one) => one.message !== message) } })), [setOpened]);

  const isCurrent = useCallback((id: string) => opened()[id]?.stamp === stampOf(latest(), id), [opened, latest, stampOf]);
  const hasFailed = useCallback((id: string) => failures()[id]?.stamp === stampOf(latest(), id), [failures, latest, stampOf]);
  // Its documents are not known as the answers are now, and nobody was told that they cannot be read.
  const readings = useCallback(() => taken.current, []);
  const needsReading = useCallback((id: string) => !isCurrent(id) && !hasFailed(id), [isCurrent, hasFailed]);
  return useMemo(
    () => ({ companies, opened, loading, hasFailed, needsReading, readings, error: refused ? failed[companyId!]!.error : null, stale, read, add, edit, picked, keepWording, forget, dismiss, isCurrent, keysNow, screen, drew, drawn, viewOf, retry: () => setFailed(() => ({})) }),
    [companies, opened, loading, hasFailed, needsReading, readings, refused, failed, setFailed, companyId, stale, read, add, edit, picked, keepWording, forget, dismiss, isCurrent, keysNow, drew, drawn, viewOf],
  );
}

export type SetupDocuments = ReturnType<typeof useSetupDocuments>;
