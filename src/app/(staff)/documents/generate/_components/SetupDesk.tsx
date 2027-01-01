"use client";

import { ownValue } from "@/lib/own-value";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { FieldWarning } from "@/components/ui/FieldWarning";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";
import { listsOfTemplate } from "@/lib/templates/party/lists-of-template";
import { offeredTo } from "@/lib/templates/party/offered-to";
import type { Party } from "@/lib/templates/party/party-types";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { SamePersonAsk } from "../../../_shared/SamePersonAsk";
import { LiveDesk } from "../../_live/_components/LiveDesk";
import type { DeskAsks } from "../../_live/_lib/desk-types";
import { openQuestions } from "../../_live/_lib/open-questions";
import { livePeopleNames } from "../../_live/_lib/live-people-names";
import { typedValue } from "../../_live/_lib/typed-value";
import { useLiveDesk } from "../../_live/_lib/use-live-desk";
import { addedOrder } from "../_lib/added-order";
import type { DocumentAt } from "../_lib/document-at";
import type { SoughtPlace } from "../_lib/document-place";
import { documentAnswers } from "../_lib/document-answers";
import { documentOpen } from "../_lib/document-open";
import { documentStops } from "../_lib/document-stops";
import { documentProblems } from "../_lib/document-problems";
import { keepPickedPerson } from "../_lib/keep-picked-person";
import { listTag } from "../_lib/list-tag";
import { setPersonAnswer } from "../_lib/set-person-answer";
import type { OpenedCompany, OpenedDocument } from "../_lib/setup-types";
import { setupSourceText } from "../_lib/setup-source-text";
import type { SetupDocuments } from "../_lib/use-setup-documents";
import { useSetupReader } from "../_lib/use-setup-reader";
import type { WizardState } from "../_lib/wizard-types";
import { SetupAgreementCard } from "./SetupAgreementCard";
import { SetupMoreQuestions } from "./SetupMoreQuestions";
import { SetupPersonAsks } from "./SetupPersonAsks";
import { SetupSubject } from "./SetupSubject";
import { SetupWordSections } from "./SetupWordSections";
import { SetupWordPeople } from "./SetupWordPeople";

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
  /** Another document that still needs something, by name. */
  nextDocument: { name: string; onGo: () => void } | null;
  /** The place in it somebody asked to be brought to. */
  sought: SoughtPlace | null;
}

const NOBODY: Readonly<Record<string, string>> = {};

// The screen of one document that is not made yet: the live editor (LiveDesk), where every answer is this document's own.
export function SetupDesk({ at, one, company, companyName, state, latest, change, documents, nameOf, userId, nextDocument, sought }: SetupDeskProps) {
  const { companyId, templateId } = at;
  // Every document lists its people itself, and asks about them what its own template asks.
  const lists = useMemo(() => listsOfTemplate(company.lists, templateId), [company.lists, templateId]);
  // As this document asks them: another template of the batch may have another field under the same key.
  const { specs } = one;
  const { shared, questions } = useMemo(() => splitCompanyQuestions(specs), [specs]);
  const about = documentAnswers(state, at, company.defaults).personAnswers;
  const reader = useSetupReader(at, latest, documents.picked);
  const answerOf = (key: string) => ownValue(documentAnswers(latest(), at, documents.opened()[companyId]?.defaults).companyAnswers, key);
  const problems = documentProblems(state, company, at);
  // Said above the document (SetupNotices) or at its own place beside it, so not a second time in the line over its text.
  const toldElsewhere = [...documentStops(company, templateId), ...Object.values(problems)];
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
  const { editor, showLatest } = desk;
  const { screen, opened } = documents;
  const started = useRef<LiveDocument>(one.live);
  useEffect(() => {
    if (!editor) return;
    const now = opened()[companyId]?.documents.find((known) => known.templateId === templateId)?.live;
    if (now && now !== started.current) showLatest.current(now);
    const mine = { at: { companyId, templateId }, show: (live: LiveDocument, step?: boolean) => showLatest.current(live, step) };
    screen.current = mine;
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

  // A list of people has another name on the page than in the answers (listTag), and an answer about somebody in it is found with its list.
  const place = useMemo(() => {
    const list = sought?.key?.split("\n")[0];
    return sought && { key: sought.key, list: list && !one.word ? list.replaceAll("-", "_").replaceAll("+", "__") : list, blank: sought.blank };
  }, [sought, one.word]);

  const underList = (list: string): ReactNode => {
    const tag = listTag(lists, list);
    if (tag === null) return null;
    // Something about the answers of its people is told here too while their boxes are empty.
    const wrong = Object.entries(problems).flatMap(([key, message]) => (key === tag || (key.startsWith(tag + "\n") && !Object.values(about[tag]?.[key.split("\n")[1]!] ?? {}).some(Boolean)) ? [message] : []));
    return wrong.map((message) => <FieldWarning key={message}>{message}</FieldWarning>);
  };
  const underPerson = (list: string, key: string): ReactNode => {
    const section = lists.find(({ section: tag }) => tag === listTag(lists, list));
    if (!section) return null;
    const party = [...section.companies.flatMap(offeredTo), ...(company.everyone ?? []), ...Object.values(state.pickedContacts)].find((known) => known.key === key);
    return (
      <SetupPersonAsks
        section={section}
        party={{ key, corporate: party?.corporate ?? false }}
        answers={about[section.section]?.[key] ?? NOBODY}
        open={openQuestions(desk.live, { list, key })}
        problems={problems}
        onAnswer={(field, value) => {
          change((now) => setPersonAnswer(now, at, { section: section.section, personKey: key, fieldKey: field }, value, company.defaults));
          const type = section.fields.find((asked) => asked.key === field)!.type;
          // The page shows it at once, at each entry this person has in the list.
          for (const person of desk.live.state.people[list] ?? []) {
            if (personRecordKey(person.key) === key && Object.hasOwn(person.fields, "item." + field)) desk.change({ ["item." + field]: typedValue(formatPersonAnswer(value, type).text) }, { list, key: person.key });
          }
        }}
      />
    );
  };
  const onFound = (party: Party) => void change((now) => ({ ...now, pickedContacts: { ...now.pickedContacts, [party.key]: party } }));
  const asks: DeskAsks = { reader, source: company.source, names: NOBODY, sourceText: setupSourceText, problems, agreed: one.agreed, answerOf: (key) => ownValue(documentAnswers(state, at, company.defaults).companyAnswers, key), contacts: state.pickedContacts, onFound };
  const offered = useMemo(() => Object.fromEntries(lists.map((section) => [section.section.replaceAll("-", "_").replaceAll("+", "__"), section.companies.flatMap(offeredTo)])), [lists]);
  const given: ResolutionList | null = one.resolutions && { subject: one.resolutions.subject, items: one.resolutions.items };
  return (
    <LiveDesk
      title={nameOf(templateId)}
      desk={desk}
      asks={asks}
      made={one.word ? null : one.made}
      paper={one.paper}
      lists={offered}
      everyone={company.everyone}
      onAdd={(added, order, numbered) => documents.add(at, added, addedOrder({ made: one.made, live: desk.live }, order, numbered))}
      resolutionsInText={one.resolutions !== null}
      record={one.record}
      underList={underList}
      underPerson={underPerson}
      above={<SamePersonAsk companyId={companyId} names={livePeopleNames(desk.live.state)} onChanged={() => void documents.read(companyId)} />}
      needs={documentOpen(state, company, at)?.needs.filter((need) => !toldElsewhere.includes(need))}
      stopped={toldElsewhere.length > 0}
      sought={place}
      nextDocument={nextDocument}
      instead={
        one.word ? (
          <Card title="Made from a Word file">
            <p>Its text is not shown here yet. Answer its questions, and open the document in the editor after it is made to change the text.</p>
          </Card>
        ) : undefined
      }
      extra={
        <>
          {one.word ? <SetupWordPeople at={at} company={company} state={state} change={change} problems={problems} /> : null}
          <SetupWordSections at={at} one={one} state={state} change={change} />
          <SetupAgreementCard at={at} company={company} companyName={companyName} change={change} documents={documents} />
          <SetupMoreQuestions specs={shared.filter((spec) => one.asks.includes(spec.key) && spec.key !== RESOLUTIONS_TEXT_KEY)} at={at} state={state} change={change} problems={problems} first={given && !one.word && one.resolutions?.takesSubject ? <SetupSubject at={at} read={given} state={state} change={change} /> : null} />
        </>
      }
    />
  );
}
