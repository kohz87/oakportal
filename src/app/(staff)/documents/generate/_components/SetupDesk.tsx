"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { FieldWarning } from "@/components/ui/FieldWarning";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";
import { offeredTo } from "@/lib/templates/party/offered-to";
import type { Party } from "@/lib/templates/party/party-types";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import { LiveDesk } from "../../_live/_components/LiveDesk";
import type { DeskAsks } from "../../_live/_lib/desk-types";
import { openQuestions } from "../../_live/_lib/open-questions";
import { typedValue } from "../../_live/_lib/typed-value";
import { useLiveDesk } from "../../_live/_lib/use-live-desk";
import { answerHome } from "../_lib/answer-home";
import type { DocumentAt } from "../_lib/document-at";
import { documentAsks } from "../_lib/document-asks";
import { documentProblems } from "../_lib/document-problems";
import { keepPickedPerson } from "../_lib/keep-picked-person";
import { listTag } from "../_lib/list-tag";
import { ownAnswers } from "../_lib/own-answers";
import { setOwn } from "../_lib/set-own";
import { setOwnPeople } from "../_lib/set-own-people";
import { setPersonAnswer } from "../_lib/set-person-answer";
import { setSectionTick } from "../_lib/set-section-tick";
import type { OpenedCompany, OpenedDocument } from "../_lib/setup-types";
import { setupSourceText } from "../_lib/setup-source-text";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import { useSetupReader } from "../_lib/use-setup-reader";
import type { WizardState } from "../_lib/wizard-types";
import { SetupAgreementCard } from "./SetupAgreementCard";
import { SetupMoreQuestions } from "./SetupMoreQuestions";
import { SetupPersonAsks } from "./SetupPersonAsks";
import { SetupResolutionsCard } from "./SetupResolutionsCard";
import { SetupWordPeople } from "./SetupWordPeople";
import { SharedLine } from "./SharedLine";

export interface SetupDeskProps {
  at: DocumentAt;
  one: OpenedDocument;
  company: OpenedCompany;
  companyName: string;
  state: WizardState;
  latest: () => WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
  /** The name of a template of the batch. */
  nameOf: (templateId: string) => string;
  userId: string | null;
  /** Set when another document has blanks. */
  onNextDocument: (() => void) | null;
  /** Somebody came here with Next blank, so the first blank opens. */
  startAtBlank: boolean;
  /** Changes when somebody is led to the first blank of the document that is on the screen already. */
  lead: number | null;
}

const NOBODY: Readonly<Record<string, string>> = {};

// The screen of one document that is not made yet: the live editor (LiveDesk), where every answer goes to the batch and so to each document that asks it, unless
// it is given for this one alone.
export function SetupDesk({ at, one, company, companyName, state, latest, change, documents, nameOf, userId, onNextDocument, startAtBlank, lead }: SetupDeskProps) {
  const { companyId, templateId } = at;
  const { specs, lists } = company;
  const { shared, questions } = useMemo(() => splitCompanyQuestions(specs), [specs]);
  const companyKeys = useMemo(() => new Set(questions.map((question) => question.key)), [questions]);
  const reader = useSetupReader(at, latest, documents.picked);
  const answerOf = (key: string) => ownAnswers(latest().own, at).companyAnswers?.[key] ?? latest().companyAnswers[companyId]?.[key];
  const problems = documentProblems(state, company, at);
  const desk = useLiveDesk({
    live: one.live,
    made: one.word ? null : one.made,
    read: one.made,
    userId,
    reader,
    held: useMemo(() => new Set(one.held), [one.held]),
    settle: (now, values) => keepPickedPerson(now, values, questions, answerOf),
    onChange: (before, live) => documents.edit(at, before, live),
  });

  // Once its text is there, the page takes what was read since, and every later reading.
  const { editor, showLatest, nextBlank } = desk;
  const { screen, opened } = documents;
  const started = useRef<{ live: LiveDocument; blank: boolean }>({ live: one.live, blank: startAtBlank });
  const next = useRef(nextBlank);
  useEffect(() => {
    next.current = nextBlank;
  });
  useEffect(() => {
    if (!editor) return;
    const now = opened()[companyId]?.documents.find((known) => known.templateId === templateId)?.live;
    if (now && now !== started.current.live) showLatest.current(now);
    const mine = { at: { companyId, templateId }, show: (live: LiveDocument) => showLatest.current(live) };
    screen.current = mine;
    if (started.current.blank) next.current(true);
    started.current.blank = false;
    return () => {
      if (screen.current === mine) screen.current = null;
    };
  }, [editor, screen, opened, showLatest, companyId, templateId]);

  // What stands here now is what this person has seen of the document: its text once the editor has it, or the questions of a Word file.
  const { drew } = documents;
  const { stamp } = company;
  const there = editor !== null || one.word;
  useEffect(() => {
    if (there) drew({ companyId, templateId }, one, stamp);
  }, [there, drew, companyId, templateId, one, stamp]);

  const led = useRef(lead);
  useEffect(() => {
    if (lead !== null && lead !== led.current && editor) next.current(true);
    led.current = lead;
  }, [lead, editor]);

  const others = company.documents.filter((other) => other.templateId !== templateId);
  const read = () => void documents.read(companyId);
  const labelOf = (key: string) => specs.find((spec) => spec.key === key)?.label ?? desk.live.state.fields[key]?.label ?? key;
  const under = (key: string): ReactNode => {
    // The rest of a record (its UEN) is changed in the text of one document, or on the record.
    if (isCompanyDerivedKey(key) && !companyKeys.has(key) && recordFieldType(key) === null) return null;
    const home = answerHome(state, at, key, companyKeys);
    return (
      <SharedLine
        label={labelOf(key)}
        own={home.own}
        others={others.filter((other) => documentAsks(other, key) && !answerHome(state, { companyId, templateId: other.templateId }, key, companyKeys).own).map((other) => nameOf(other.templateId))}
        companies={home.company ? 1 : state.companyIds.length}
        onOwn={(own) => {
          change((now) => setOwn(now, at, key, own, companyKeys, desk.live.state.fields[key]?.value ?? ""));
          read();
        }}
      />
    );
  };
  const underList = (list: string): ReactNode => {
    const tag = listTag(lists, list);
    if (tag === null) return null;
    const isOwn = (id: string) => Object.hasOwn(ownAnswers(state.own, { companyId, templateId: id }).people ?? {}, tag);
    // Something about the answers of its people is told here too while their boxes are empty.
    const wrong = Object.entries(problems).flatMap(([key, message]) => (key === tag || (key.startsWith(tag + "\n") && !Object.values(state.personAnswers[companyId]?.[tag]?.[key.split("\n")[1]!] ?? {}).some(Boolean)) ? [message] : []));
    return (
      <>
        {wrong.map((message) => (
          <FieldWarning key={message}>{message}</FieldWarning>
        ))}
        <SharedLine
          label={lists.find((section) => section.section === tag)?.label ?? "People"}
          own={isOwn(templateId)}
          others={others.filter((other) => Object.hasOwn(other.live.state.people, list) && !isOwn(other.templateId)).map((other) => nameOf(other.templateId))}
          onOwn={(own) => {
            change((now) => setOwnPeople(now, at, tag, own));
            read();
          }}
        />
      </>
    );
  };
  const underPerson = (list: string, key: string): ReactNode => {
    const section = lists.find(({ section: tag }) => tag === listTag(lists, list));
    if (!section) return null;
    const party = [...section.companies.flatMap(offeredTo), ...Object.values(state.pickedContacts)].find((known) => known.key === key);
    return (
      <SetupPersonAsks
        section={section}
        party={{ key, corporate: party?.corporate ?? false }}
        answers={state.personAnswers[companyId]?.[section.section]?.[key] ?? NOBODY}
        open={openQuestions(desk.live, { list, key })}
        problems={problems}
        onAnswer={(field, value) => {
          change((now) => ({ ...now, personAnswers: setPersonAnswer(now.personAnswers, { companyId, section: section.section, personKey: key, fieldKey: field }, value) }));
          const type = section.fields.find((asked) => asked.key === field)!.type;
          // The page shows it at once, at each entry this person has in the list.
          for (const person of desk.live.state.people[list] ?? []) {
            if (personRecordKey(person.key) === key && Object.hasOwn(person.fields, "item." + field)) desk.change({ ["item." + field]: typedValue(formatPersonAnswer(value, type).text) }, { list, key: person.key });
          }
        }}
      />
    );
  };
  const underSection = (id: string): ReactNode => {
    if (state.companyIds.length < 2) return null;
    const own = state.sectionTicks.companies[companyId]?.[templateId]?.[id] !== undefined;
    const on = desk.live.state.sections[id]?.on ?? false;
    return (
      <SharedLine
        label={desk.live.state.sections[id] ? "this section" : id}
        own={own}
        others={[]}
        companies={state.companyIds.length}
        onOwn={(only) => {
          change((now) => ({ ...now, sectionTicks: setSectionTick(now.sectionTicks, { companyId, templateId, sectionId: id }, only ? on : null) }));
          read();
        }}
      />
    );
  };

  const onFound = (party: Party) => void change((now) => ({ ...now, pickedContacts: { ...now.pickedContacts, [party.key]: party } }));
  const asks: DeskAsks = { reader, source: company.source, names: NOBODY, sourceText: setupSourceText, problems, answerOf: (key) => ownAnswers(state.own, at).companyAnswers?.[key] ?? state.companyAnswers[companyId]?.[key], contacts: state.pickedContacts, onFound };
  const offered = useMemo(() => Object.fromEntries(lists.map((section) => [section.section.replaceAll("-", "_").replaceAll("+", "__"), section.companies.flatMap(offeredTo)])), [lists]);
  const items = one.resolutions?.items;
  const itemIds = useMemo(() => items?.map(({ id }) => id) ?? null, [items]);
  return (
    <LiveDesk
      desk={desk}
      asks={asks}
      made={one.word ? null : one.made}
      paper={one.paper}
      lists={offered}
      ownResolutions={itemIds}
      record={one.record}
      under={under}
      underList={underList}
      underPerson={underPerson}
      underSection={underSection}
      onNextDocument={onNextDocument}
      instead={
        one.word ? (
          <Card title={nameOf(templateId)} subtitle="Made from a Word file">
            <p>Its text is not shown here yet. Answer its questions, and open the document in the editor after it is made to change the text.</p>
          </Card>
        ) : undefined
      }
      extra={
        <>
          <SetupAgreementCard at={at} company={company} companyName={companyName} change={change} documents={documents} />
          <SetupResolutionsCard at={at} one={one} latest={latest} change={change} documents={documents} />
          {one.word ? <SetupWordPeople at={at} company={company} state={state} change={change} problems={problems} /> : null}
          <SetupMoreQuestions specs={shared.filter((spec) => one.asks.includes(spec.key) && spec.key !== RESOLUTIONS_TEXT_KEY)} at={at} state={state} change={change} problems={problems} under={under} />
        </>
      }
    />
  );
}
