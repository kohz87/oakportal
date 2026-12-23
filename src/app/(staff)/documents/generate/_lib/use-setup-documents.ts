"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { liveEditorJson } from "@/components/editor/live-editor-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { openSetupDocumentsAction } from "../actions/open-setup-documents-action";
import type { PickedAnswer } from "./answer-from-values";
import type { DocumentAt } from "./document-at";
import { keepSettled } from "./keep-settled";
import { keptWording } from "./kept-wording";
import { layWording } from "./lay-wording";
import { pickedValues } from "./picked-values";
import { setupInput } from "./setup-input";
import type { OpenedCompany } from "./setup-types";
import { spreadChange } from "./spread-change";
import { useLatest } from "./use-latest";
import { whatMoved } from "./what-moved";
import type { WizardState } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection and try again. What you typed is still here.";
// How long the typing has to rest before the documents are read again.
const REST_MS = 600;

/** A document that a reading changed without the person's doing. what: see whatMoved. */
export type MovedDocument = DocumentAt & { what: string[] };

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
  const screen = useRef<{ at: DocumentAt; show: (live: LiveDocument) => void } | null>(null);
  // Changed by a reading since the person last had them on the screen: they are shown before anything goes out for signing.
  const unseen = useRef<MovedDocument[]>([]);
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

  const moved = useCallback(() => unseen.current, []);
  const saw = useCallback((at: DocumentAt) => {
    unseen.current = unseen.current.filter((one) => one.companyId !== at.companyId || one.templateId !== at.templateId);
  }, []);

  // Reads one company's documents. Null once the page holds them as the answers are now; else why not, in words.
  const read = useCallback(
    async (id: string): Promise<string | null> => {
      const ticket = ++tickets.current;
      const input = setupInput(latest(), id, keysNow());
      const stamp = JSON.stringify(input);
      setLoading(id);
      const result = await openSetupDocumentsAction(input).catch(() => null);
      if (ticket === tickets.current) setLoading(null);
      if (stamp !== stampOf(latest(), id)) return "Something changed while the documents were read. Try again.";
      if (!result?.ok) {
        const error = result?.error ?? LOST_CONTACT;
        setFailed({ companyId: id, stamp, error });
        return error;
      }
      setFailed(null);
      const { documents, settled: answers, problems, ...rest } = result.opened;
      const before = latest();
      const was = opened()[id];
      const next = documents.map((one) => layWording({ ...one, live: liveEditorJson(one.live) }, was?.documents.find((known) => known.templateId === one.templateId), before.wording[id]?.[one.templateId]));
      // The versions first seen are the ones the batch is made from, until somebody reads a template again.
      const after = change((now) => {
        const kept = keepSettled(now, id, answers);
        return { ...kept, versions: { ...Object.fromEntries(now.templateIds.flatMap((one) => (rest.versions[one] === undefined ? [] : [[one, rest.versions[one]]]))), ...now.versions } };
      });
      settled.current(before, after);
      for (const one of next) {
        const old = was?.documents.find((known) => known.templateId === one.templateId);
        const what = old ? whatMoved({ document: old, lists: was!.lists }, { document: one, lists: rest.lists }, was!.stamp === stamp) : null;
        if (!what) continue;
        const at = { companyId: id, templateId: one.templateId };
        const known = unseen.current.find((other) => other.companyId === id && other.templateId === one.templateId);
        unseen.current = [...unseen.current.filter((other) => other !== known), { ...at, what: [...new Set([...(known?.what ?? []), ...what])] }];
      }
      const { questions } = splitCompanyQuestions(rest.specs);
      picks.current[id] = [...(picks.current[id] ?? []), ...next.flatMap((one) => pickedValues(one.made.state, questions, after, { companyId: id, templateId: one.templateId }))].slice(-400);
      // A company nobody spoke of again keeps what was told about it until it is read for another reason.
      setOpened((all) => ({ ...all, [id]: { ...rest, problems: [...(was?.problems.filter((one) => one.gone) ?? []), ...problems].filter((one, i, list) => list.findIndex((other) => other.message === one.message) === i), stamp: "", documents: next } }));
      setOpened((all) => ({ ...all, [id]: { ...all[id]!, stamp: stampOf(after, id) } }));
      if (screen.current?.at.companyId === id) {
        const shown = next.find((one) => one.templateId === screen.current!.at.templateId);
        if (shown) screen.current.show(shown.live);
      }
      return null;
    },
    [latest, change, opened, setOpened, stampOf, keysNow],
  );

  const stamp = companyId === null ? null : stampOf(state, companyId);
  const known = companyId === null ? undefined : companies[companyId];
  const stale = stamp !== null && known?.stamp !== stamp;
  const refused = failed !== null && failed.companyId === companyId && failed.stamp === stamp;
  useEffect(() => {
    if (companyId === null || !stale || refused) return;
    // The document on the screen changes before the person's eyes.
    const readShown = async () => {
      await read(companyId);
      if (screen.current) saw(screen.current.at);
    };
    const timer = setTimeout(() => void readShown(), opened()[companyId] ? REST_MS : 0);
    return () => clearTimeout(timer);
  }, [companyId, stamp, stale, refused, read, opened, saw]);

  // Somebody changed the document on the screen: its answers go to the batch, its words stay with it.
  const edit = useCallback(
    (at: DocumentAt, before: LiveState, live: LiveDocument) => {
      const company = opened()[at.companyId];
      if (!company) return;
      setOpened((all) => ({ ...all, [at.companyId]: { ...company, documents: company.documents.map((one) => (one.templateId === at.templateId ? { ...one, live } : one)) } }));
      if (before === live.state) return;
      const { shared, questions } = splitCompanyQuestions(company.specs);
      change((now) => spreadChange(now, at, before, live.state, { shared, questions, lists: company.lists, picks: picks.current[at.companyId] ?? [] }));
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
    unseen.current = unseen.current.filter((one) => !drop(one));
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
    () => ({ companies, opened, loading, error: refused ? failed!.error : null, stale, read, edit, picked, keepWording, forget, dismiss, isCurrent, keysNow, screen, moved, saw, retry: () => setFailed(null) }),
    [companies, opened, loading, refused, failed, stale, read, edit, picked, keepWording, forget, dismiss, isCurrent, keysNow, moved, saw],
  );
}

export type SetupDocuments = ReturnType<typeof useSetupDocuments>;
