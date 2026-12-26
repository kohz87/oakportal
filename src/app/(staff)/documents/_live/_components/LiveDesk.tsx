"use client";

import { EditorContent } from "@tiptap/react";
import { useEffect, useMemo, useRef, type KeyboardEvent, type ReactNode } from "react";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { writeOwnText } from "@/components/editor/write-own-text";
import { useDismiss } from "@/components/shell/useDismiss";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/useToast";
import { countNoun } from "@/lib/labels/count-noun";
import { chosenSections } from "@/lib/live-doc/chosen-sections";
import { countDeadRefs } from "@/lib/live-doc/count-dead-refs";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveQuestions } from "@/lib/live-doc/live-questions";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { letterVars } from "@/lib/templates/letter/letter-vars";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { marginVars } from "@/lib/templates/margins/margin-vars";
import type { Paper } from "@/lib/templates/margins/paper";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { isItemSection } from "@/lib/templates/resolutions/is-item-section";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { Party } from "@/lib/templates/party/party-types";
import { leftBlankText } from "../../generate/_lib/left-blank-text";
import { chosenField } from "../_lib/chosen-field";
import { countFieldPlaces } from "../_lib/count-field-places";
import type { DeskAsks } from "../_lib/desk-types";
import { focusFirst } from "../_lib/focus-first";
import { keepBoxClear } from "../_lib/keep-box-clear";
import { openQuestions } from "../_lib/open-questions";
import { scrollToPlace } from "../_lib/scroll-to-place";
import { tickableSections } from "../_lib/tickable-sections";
import { typedValue } from "../_lib/typed-value";
import { wordingNeeds } from "../_lib/wording-needs";
import type { LiveDeskState } from "../_lib/use-live-desk";
import { useSideInSight } from "../_lib/use-side-in-sight";
import { BlankStepper } from "./BlankStepper";
import { FieldPopover } from "./FieldPopover";
import { LiveDetails } from "./LiveDetails";
import { LivePeople } from "./LivePeople";
import { LiveQuestions } from "./LiveQuestions";
import { LiveSections } from "./LiveSections";

export interface LiveDeskProps {
  desk: LiveDeskState;
  asks: DeskAsks;
  made: LiveDocument | null;
  /** The page it prints on. */
  paper: Paper;
  /** Whom the company lists today for each of the document's lists of people. */
  lists: Readonly<Record<string, readonly Party[]>>;
  /** Everybody on the company's record, for Add person. */
  everyone?: readonly Party[];
  /** The ids of the resolutions, when the page has a card of its own for them: it switches them and takes in their text. */
  ownResolutions?: readonly string[] | null;
  /** What the records say, by field, beside what the document was made with. */
  record?: Readonly<Record<string, string>>;
  /** What the page adds under a list of people and under a listed person. */
  underList?: (list: string) => ReactNode;
  underPerson?: (list: string, key: string) => ReactNode;
  /** More cards beside the document. */
  extra?: ReactNode;
  /** Shown in place of the page, for a document that has none here. */
  instead?: ReactNode;
  /** What it needs beside its blanks, in words. Without it, what its text alone tells. */
  needs?: readonly string[];
  /** Set when other documents beside this one have blanks: Next blank goes there after the last one here. */
  onNextDocument?: (() => void) | null;
}

const NOTHING = {};
const NOBODY: readonly Party[] = [];

// The screen of a live document: its page with the formatting bar at the left, its sections, people and questions at the right. The whole scrolls as one page; on a phone the questions follow
// the page, with a link to them above it. Escape goes from a box to its place in the text, and a field in the text to its box.
export function LiveDesk({ desk, asks, made, paper, lists, everyone = NOBODY, ownResolutions = null, record = NOTHING, underList, underPerson, extra, instead, needs, onNextDocument = null }: LiveDeskProps) {
  const { toast } = useToast();
  const { editor, doc, live, popAt, setPopAt, change } = desk;
  const { state } = live;
  const popBox = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  useSideInSight(side);
  const pressed = useRef(false);
  const page = pageLetterOf(live.doc);
  const shown = useMemo(
    () => ({ sections: chosenSections(live).flatMap(({ attrs }) => (ownResolutions && isItemSection(attrs, ownResolutions) ? [] : [attrs])), ...liveQuestions(live), blanks: findBlanks(live).length, open: openQuestions(live), leftBlank: leftBlankText(leftBlankKeys(live)), deadRefs: countDeadRefs(live), needs: wordingNeeds(live) }),
    [live, ownResolutions],
  );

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
    const found = instead ? shown.blanks > 0 && !side.current?.contains(document.activeElement) && firstBlankBox() : desk.nextBlank(onNextDocument === null);
    if (!found) onNextDocument?.();
  };
  const goToBox = (key: string) => {
    const box = side.current?.querySelector<HTMLElement>("[data-live-key=" + CSS.escape(key) + "]");
    if (!box) return;
    box.closest("details")?.setAttribute("open", "");
    setPopAt(null);
    focusFirst(box);
    box.scrollIntoView({ block: "nearest" });
  };
  const hasBox = (key: string) => [...shown.questions, ...shown.details].some((one) => one.key === key);
  const boxKey = (target: EventTarget | null) => (target instanceof Element ? (target.closest<HTMLElement>("[data-live-key]")?.dataset.liveKey ?? null) : null);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = boxKey(event.target);
    // An open list or calendar takes the first Escape for itself.
    if (event.key !== "Escape" || event.defaultPrevented || !key || !editor || (event.target as Element).closest("[aria-expanded=true]")) return;
    const pos = desk.placeAt(key);
    if (pos !== null) desk.goTo(pos, false);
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
  const asked = ownResolutions ? shown.questions.filter(({ key }) => key !== RESOLUTIONS_TEXT_KEY) : shown.questions;
  const missing = shown.details.filter(({ key }) => state.fields[key]!.value.trim() === "").length;
  const places = popAttrs ? countFieldPlaces(live, popAttrs) : 0;
  return (
    <div className="live-two" data-paper={paper.pageSize}>
      <div className="live-page">
        {instead ?? <EditorToolbar editor={editor} documentMode page={page ?? DEFAULT_LETTER} />}
        <BlankStepper blanks={shown.blanks} needs={needs ?? shown.needs} leftBlank={shown.leftBlank} deadRefs={shown.deadRefs} more={onNextDocument !== null} typed={instead === undefined} onNext={nextBlank} onQuestions={() => side.current?.scrollIntoView({ block: "start" })} />
        <div className="live-pane" hidden={instead !== undefined}>
          <div className="tpl-paper live-paper" style={{ ...letterVars(page), ...marginVars(ownMarginsOf(live.doc) ?? paper.margins) }}>
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
      <div className="live-side" ref={side} role="region" aria-label="Questions of this document" onKeyDown={onKey}>
        <LiveSections sections={shown.sections} state={state} onSwitch={desk.switchSection} />
        <LivePeople
          state={state}
          ownResolutions={ownResolutions !== null}
          offered={lists}
          everyone={everyone}
          busy={desk.picking}
          onPerson={(...picked) => void desk.setPerson(...picked)}
          onAdded={(party) => party.sources.includes("contacts") && asks.onFound?.(party)}
          onDetail={(list, key, name, value) => void change({ [name]: typedValue(value) }, { list, key })}
          asked={underPerson}
          under={underList}
        />
        {extra}
        {asked.length > 0 ? (
          <Card title="Questions" subtitle={tickableSections(shown.sections).length > 0 ? "Only what the sections that are on need." : "Change an answer and the document follows."}>
            <div className="live-questions">
              <LiveQuestions {...questions} questions={asked} />
            </div>
          </Card>
        ) : null}
        {shown.details.length > 0 ? (
          <LiveDetails blanks={missing}>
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
