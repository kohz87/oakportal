"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { DocumentToolbar } from "@/components/editor/DocumentToolbar";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { SheetPaper } from "@/components/editor/sheets/SheetPaper";
import { writeOwnText } from "@/components/editor/write-own-text";
import { useDismiss } from "@/components/shell/useDismiss";
import { Card } from "@/components/ui/Card";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useToast } from "@/components/ui/useToast";
import { ownValue } from "@/lib/own-value";
import { countNoun } from "@/lib/labels/count-noun";
import { LIVE_PROBLEMS } from "@/components/editor/live-problems";
import { askedCodeAnswers } from "@/lib/live-doc/asked-code-answers";
import { liveFieldNames } from "@/lib/live-doc/live-field-names";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveQuestions } from "@/lib/live-doc/live-questions";
import { liveSignPlaces } from "@/lib/live-doc/live-sign-places";
import { openPoints } from "@/lib/live-doc/open-points";
import { unreachedPeople } from "@/lib/live-doc/people/unreached-people";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { noResolutionNeed } from "@/lib/live-doc/sections/no-resolution-need";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { Paper } from "@/lib/templates/margins/paper";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { Party } from "@/lib/templates/party/party-types";
import { whoSigns } from "@/lib/templates/signatures/who-signs";
import { leftBlankText } from "../../generate/_lib/left-blank-text";
import { chosenField } from "../_lib/chosen-field";
import { countFieldPlaces } from "../_lib/count-field-places";
import type { AddSections, DeskAsks } from "../_lib/desk-types";
import { focusFirst } from "../_lib/focus-first";
import { livePeopleLists, type LivePeopleList } from "../_lib/live-people-lists";
import { peopleInSections } from "../_lib/people-in-sections";
import { keepBoxClear } from "../_lib/keep-box-clear";
import { openQuestions } from "../_lib/open-questions";
import { scrollToPlace } from "../_lib/scroll-to-place";
import { typedValue } from "../_lib/typed-value";
import type { LiveDeskState } from "../_lib/use-live-desk";
import { useSideInSight } from "../_lib/use-side-in-sight";
import { withCodeProblems } from "../_lib/with-code-problems";
import { BlankStepper } from "./BlankStepper";
import { ColourLegend } from "./ColourLegend";
import { FieldPopover } from "./FieldPopover";
import { LiveDetails } from "./LiveDetails";
import { LivePeople } from "./LivePeople";
import { LiveQuestions } from "./LiveQuestions";
import { PeopleList } from "./PeopleList";
import { SectionsCard } from "./SectionsCard";

export interface LiveDeskProps {
  /** The name of the document. With it the page is one card with the name, how it stands and the toolbar as its head, and people stand under their section. */
  title?: string;
  desk: LiveDeskState;
  asks: DeskAsks;
  made: LiveDocument | null;
  /** The page it prints on. */
  paper: Paper;
  /** Whom the company lists today for each of the document's lists of people. */
  lists: Readonly<Record<string, readonly Party[]>>;
  /** Everybody on the company's record, for Add person; null when that is not known. */
  everyone?: readonly Party[] | null;
  /** Puts new sections in this document. */
  onAdd: AddSections;
  /** The text for its resolutions is not asked beside the document, and the blank one is not listed as one of them. */
  resolutionsInText?: boolean;
  /** What the records say, by field, beside what the document was made with. */
  record?: Readonly<Record<string, string>>;
  /** What the page adds under a list of people and under a listed person. */
  underList?: (list: string) => ReactNode;
  underPerson?: (list: string, key: string) => ReactNode;
  /** Said above its lists of people. */
  above?: ReactNode;
  /** More cards beside the document. */
  extra?: ReactNode;
  /** Shown in place of the page, for a document that has none here. */
  instead?: ReactNode;
  /** What it needs beside its blanks, in words. Without it, what its text alone tells. */
  needs?: readonly string[];
  /** Something the page says above keeps it from being complete. */
  stopped?: boolean;
  /** The place somebody asked to be brought to: the question or list of people with this name, else its first blank. Another object each time. */
  sought?: { key?: string; list?: string; blank?: boolean } | null;
  /** Another document that still needs something, by name (BlankStepper). */
  nextDocument?: { name: string; onGo: () => void } | null;
}

const NOTHING = {};
// Its pages depend on nothing but its text and values, which are both in the editor.
const NO_MORE: readonly unknown[] = [];

// The screen of a live document: its page with the formatting bar at the left, its people, sections and questions at the right, in that order. The whole scrolls as one page; on a phone one of the two shows at a time, with
// a switch above them. Escape goes from a box to its place in the text, and a field in the text to its box.
export function LiveDesk({ title, desk, asks: given, made, paper, lists, everyone = null, onAdd, resolutionsInText = false, record = NOTHING, underList, underPerson, above, extra, instead, needs, stopped, sought: wanted = null, nextDocument = null }: LiveDeskProps) {
  const { toast } = useToast();
  const { editor, doc, live, popAt, setPopAt, change } = desk;
  const { state } = live;
  const asks = withCodeProblems(given, askedCodeAnswers(live));
  const { sections } = desk;
  // Which side a phone shows; a wide screen has both.
  const [view, setView] = useState<"paper" | "side">("paper");
  const show = (next: typeof view) => flushSync(() => setView(next));
  const popBox = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  useSideInSight(side);
  const pressed = useRef(false);
  const page = pageLetterOf(live.doc);
  const shown = useMemo(() => ({ ...liveQuestions(live), ...openPoints(live), open: openQuestions(live), leftBlank: leftBlankText(leftBlankKeys(live), liveFieldNames(live.state, leftBlankKeys(live))), noResolution: noResolutionNeed(live), signs: whoSigns(liveSignPlaces(live)), unreached: unreachedPeople(live) }), [live]);
  // What is wrong with a value shows on the paper too. As text, for the same problems are a new object each time.
  const problems = JSON.stringify(asks.problems ?? {});
  useEffect(() => {
    if (!editor || editor.isDestroyed || JSON.stringify(LIVE_PROBLEMS.getState(editor.state) ?? {}) === problems) return;
    editor.view.dispatch(editor.state.tr.setMeta(LIVE_PROBLEMS, JSON.parse(problems)).setMeta("addToHistory", false));
  }, [editor, problems]);
  // What was chosen in the list is brought into sight.
  const [sought, setSought] = useState(0);
  useEffect(() => {
    if (sought > 0) editor?.view.dom.querySelector(".tpl-sec-on")?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [editor, sought]);

  const popField = popAt === null ? null : doc?.nodeAt(popAt);
  const popAttrs = doc && popField ? chosenField(doc, popAt!) : null;
  const closePop = () => {
    // Back to the text for the keyboard; a click elsewhere then moves on to what was clicked.
    if (popBox.current?.contains(document.activeElement)) editor?.view.focus();
    setPopAt(null);
  };
  useDismiss(popBox, popAttrs !== null, closePop);

  // A document without its page here has its blanks in the boxes alone.
  const firstBlankBox = () => {
    const blank = [...shown.details, ...shown.questions].find(({ key }) => state.fields[key]!.value.trim() === "");
    const box = blank && side.current?.querySelector<HTMLElement>("[data-live-key=" + CSS.escape(blank.key) + "]");
    if (!box) return false;
    box.closest("details")?.setAttribute("open", "");
    focusFirst(box);
    box.scrollIntoView({ block: "center" });
    return true;
  };
  const nextBlank = () => {
    if (!instead) show("paper");
    if (instead) firstBlankBox();
    else desk.nextBlank();
  };
  const goToBox = (key: string) => {
    const box = side.current?.querySelector<HTMLElement>("[data-live-key=" + CSS.escape(key) + "]");
    if (!box) return;
    box.closest("details")?.setAttribute("open", "");
    setPopAt(null);
    show("side");
    focusFirst(box);
    box.scrollIntoView({ block: "nearest" });
  };
  const goToPlace = ({ key, list, blank }: NonNullable<LiveDeskProps["sought"]>) => {
    const named = [key && "[data-live-key=" + CSS.escape(key) + "]", list && "[data-live-list=" + CSS.escape(list) + "]"].filter(Boolean).join();
    const box = named ? side.current?.querySelector<HTMLElement>(named) : null;
    if (!box) return blank || key ? void (instead ? firstBlankBox() : desk.nextBlank()) : undefined;
    box.closest("details")?.setAttribute("open", "");
    show("side");
    // The very box something is wrong with, in a list of many.
    const wrong = box.querySelector<HTMLElement>("[aria-invalid=true]");
    if (wrong) wrong.focus({ preventScroll: true });
    else focusFirst(box);
    keepBoxClear(wrong ?? box);
  };
  const go = useRef(goToPlace);
  useEffect(() => {
    go.current = goToPlace;
  });
  // Once its text is there, and the page has laid over it what was read since.
  const ready = editor !== null || Boolean(instead);
  useEffect(() => {
    if (!wanted || !ready) return;
    const timer = setTimeout(() => go.current(wanted));
    return () => clearTimeout(timer);
  }, [wanted, ready]);
  const hasBox = (key: string) => [...shown.questions, ...shown.details].some((one) => one.key === key);
  const boxKey = (target: EventTarget | null) => (target instanceof Element ? (target.closest<HTMLElement>("[data-live-key]")?.dataset.liveKey ?? null) : null);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = boxKey(event.target);
    // An open list or calendar takes the first Escape for itself.
    if (event.key !== "Escape" || event.defaultPrevented || !key || !editor || (event.target as Element).closest("[aria-expanded=true]")) return;
    const pos = desk.placeAt(key);
    if (pos === null) return;
    show("paper");
    desk.goTo(pos, false);
  };
  // The box being typed in stays marked in the text while the text is made anew round it.
  useEffect(() => {
    const panel = side.current;
    // Not while a mouse button is down: what is pressed would move away under it, and the click would be lost.
    const clear = (box: Element) => {
      const show = () => void (document.activeElement === box && keepBoxClear(box));
      if (pressed.current) window.addEventListener("pointerup", () => setTimeout(show), { once: true });
      else show();
    };
    const press = (event: PointerEvent) => void (pressed.current = event.type === "pointerdown");
    const place = (event: FocusEvent) => {
      const key = event.type === "focusin" ? boxKey(event.target) : boxKey(event.relatedTarget);
      desk.markPlace(key);
      if (event.type === "focusin") clear(event.target as Element);
      if (event.type === "focusin" && key && !pressed.current) scrollToPlace(desk.placeOf(key), true, event.target as Element);
    };
    // A box that was clicked stays under the mouse; the page shows its place once something is typed.
    const typed = (event: Event) => {
      const key = boxKey(event.target);
      if (key) scrollToPlace(desk.placeOf(key), true, event.target as Element);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointerup", press, true);
    window.addEventListener("pointercancel", press, true);
    panel?.addEventListener("focusin", place);
    panel?.addEventListener("focusout", place);
    panel?.addEventListener("input", typed);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("pointerup", press, true);
      window.removeEventListener("pointercancel", press, true);
      panel?.removeEventListener("focusin", place);
      panel?.removeEventListener("focusout", place);
      panel?.removeEventListener("input", typed);
    };
  });

  const questions = { asks, live, made, record, open: shown.open, onChange: (values: Parameters<typeof change>[0]) => void change(values) };
  const asked = resolutionsInText ? shown.questions.filter(({ key }) => key !== RESOLUTIONS_TEXT_KEY) : shown.questions;
  const missing = shown.details.filter(({ key }) => state.fields[key]!.value.trim() === "").length;
  const places = popAttrs ? countFieldPlaces(live, popAttrs) : 0;
  const stepper = <BlankStepper blanks={shown.blanks} needs={(needs ?? shown.needs).filter((need) => need !== shown.noResolution)} toCheck={shown.toCheck} stopped={stopped || shown.noResolution !== null} leftBlank={shown.leftBlank} deadRefs={shown.deadRefs} nextDocument={nextDocument} typed={instead === undefined} legend={!title} onNext={nextBlank} />;
  const peopleLists = livePeopleLists(state, lists, everyone, shown.signs).filter(({ repeat }) => !(resolutionsInText && repeat === "resolutions"));
  const inSections = title && !instead ? peopleInSections(live, peopleLists) : undefined;
  const people = {
    state,
    offered: lists,
    everyone,
    unreached: shown.unreached,
    busy: desk.picking,
    onPerson: (...picked: Parameters<typeof desk.setPerson>) => void desk.setPerson(...picked),
    onOrder: desk.arrange,
    onAdded: (party: Party) => void (party.sources.includes("contacts") && asks.onFound?.(party)),
    onDetail: (list: string, key: string, name: string, value: string) => void change({ [name]: typedValue(value) }, { list, key }),
    asked: underPerson,
    under: underList,
  };
  return (
    <div className="live-two" data-paper={paper.pageSize} data-view={view}>
      <div className="live-view">
        <SegmentedControl label="Show" compact items={[{ value: "paper", label: "Paper" }, { value: "side", label: "People and sections" }]} value={view} onChange={(next) => setView(next as typeof view)} />
      </div>
      <div className="live-page">
        {title ? (
          <div className="live-head">
            <h2>{title}</h2>
            {stepper}
          </div>
        ) : null}
        {instead ?? <DocumentToolbar editor={editor} page={page ?? DEFAULT_LETTER} end={title ? <ColourLegend typed /> : null} />}
        {title ? null : stepper}
        <div className="live-pane" hidden={instead !== undefined}>
          <SheetPaper className="live-paper" editor={editor} paper={paper} letter={page} margins={ownMarginsOf(live.doc)} copy={async (follows) => (await import("@/components/editor/sheets/print-live")).printLive(editor!.state.doc, follows)} follows={NO_MORE} />
        </div>
      </div>
      <div className="live-side" ref={side} role="region" aria-label="People, sections and questions of this document" onKeyDown={onKey}>
        {above}
        <LivePeople lists={inSections ? peopleLists.filter((one) => ![...inSections.values()].flat().includes(one)) : peopleLists} {...people} />
        {instead ? null : (
          <SectionsCard
            sections={sections}
            live={live}
            canEdit={editor !== null}
            onAdd={onAdd}
            onWords={(id) => {
              show("paper");
              sections.choose(id);
              editor?.view.focus();
              setSought((count) => count + 1);
            }}
            onChosen={() => setSought((count) => count + 1)}
            need={shown.noResolution}
            people={inSections}
            drawPeople={(list: LivePeopleList) => <PeopleList of={list} inSection {...people} />}
          />
        )}
        {extra}
        {asked.length > 0 ? (
          <Card title="Questions" subtitle={sections.rows.some(({ always }) => !always) ? "Only what the sections that are on need." : "Change an answer and the document follows."}>
            <div className="live-questions">
              <LiveQuestions {...questions} questions={asked} />
            </div>
          </Card>
        ) : null}
        {shown.details.length > 0 ? (
          <LiveDetails blanks={missing} wrong={shown.details.flatMap(({ key }) => ownValue(asks.problems, key) ?? [])}>
            <LiveQuestions {...questions} questions={shown.details} />
          </LiveDetails>
        ) : null}
      </div>
      {popAttrs && editor ? (
        <FieldPopover
          key={popAt}
          boxRef={popBox}
          state={state}
          attrs={popAttrs}
          places={places}
          asks={asks}
          anchor={() => editor.view.nodeDOM(popAt!) as Element | null}
          onBox={!popAttrs.person && hasBox(popAttrs.key) ? () => goToBox(popAttrs.key) : null}
          onChange={(values, another) => {
            closePop();
            if (Object.keys(values).length === 0 || change(values, popAttrs.person, another)) return;
            if (another) return toast("Now another person. Their ID number is blank, and marked in the text.", { key: "live-document" });
            const printsNothing = readLiveField(readLiveEditor(editor.state.doc).state, popAttrs)?.mayBeBlank;
            toast(values[popAttrs.key]?.value.trim() === "" ? (printsNothing ? "Now blank. Nothing prints there." : "Now blank, and marked in the text.") : "Changed in " + countNoun(places, "place") + ". Your wording is untouched.", { key: "live-document" });
          }}
          onOwnText={popField?.type.name !== "oakField" ? null : (text) => {
            const tr = writeOwnText(editor.state, popAt!, text);
            closePop();
            if (!tr) return;
            editor.view.dispatch(tr);
            toast("Your own text now. It no longer follows “" + (readLiveField(state, popAttrs)?.label ?? popAttrs.key) + "”.", { key: "live-document" });
          }}
        />
      ) : null}
    </div>
  );
}
