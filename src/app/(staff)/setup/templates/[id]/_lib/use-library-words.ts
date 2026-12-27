"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadSectionWordingsAction } from "../actions/load-section-wordings-action";
import { refreshSectionWordingsAction } from "../actions/refresh-section-wordings-action";
import { changedWordings, type ChangedWording } from "./changed-wordings";

type Words = ReadonlyMap<string, TiptapNode>;

// The wording of the library the paper of a template shows. It is read again whenever somebody comes back to the page, and before a publish. fresh gives the wording of now; changed, what of it is other
// than this person has published or put in with their own eyes on it, until agree.
export function useLibraryWords({ templateId, editor, loaded, labelOf }: { templateId: string; editor: Editor | null; loaded: Readonly<Record<string, TiptapNode>>; labelOf: (name: string) => string }) {
  const [words, setWords] = useState<Words>(() => new Map(Object.entries(loaded)));
  const now = useRef(words);
  const shown = useRef(new Map(words));
  // Those the text on screen prints, as the last reading found them.
  const printed = useRef<ReadonlySet<string>>(new Set());
  // The editor hears of it at once, not when the page is drawn again: what is asked of the wording right after it came in, such as which fields clash, is asked there.
  const tell = (next: Words) => {
    if (editor && SECTION_VIEW.getState(editor.state)?.words !== next) editor.view.dispatch(editor.state.tr.setMeta(SECTION_VIEW, { words: next }).setMeta("addToHistory", false));
  };
  const put = (next: Words) => {
    now.current = next;
    setWords(next);
    tell(next);
  };
  useEffect(() => tell(now.current), [editor]); // eslint-disable-line react-hooks/exhaustive-deps -- every later change is told by put
  // Somebody put these in just now, and sees them.
  const learn = (more: Record<string, TiptapNode>) => {
    for (const [name, wording] of Object.entries(more)) shown.current.set(name, wording);
    put(new Map([...now.current, ...Object.entries(more)]));
  };
  const need = async (names: string[]): Promise<string | null> => {
    const result = await loadSectionWordingsAction(names).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your connection and try again." }));
    if (!result.ok) return result.error;
    learn(result.words);
    return null;
  };
  const fresh = async (): Promise<Words> => {
    const names = editor ? templatePartialKeys(editor.getJSON() as TiptapNode) : [];
    if (names.length === 0) {
      printed.current = new Set();
      return now.current;
    }
    const before = now.current;
    const result = await refreshSectionWordingsAction(templateId, names).catch(() => ({ ok: false as const }));
    if (!result.ok) return now.current;
    const found = Object.entries(result.words);
    printed.current = new Set(Object.keys(result.words));
    // One that was asked for and did not come is gone; the others stay, for an Undo that brings them back. What came in while it was read is newer than the answer.
    const asked = new Set([...names, ...found.flatMap(([, wording]) => templatePartialKeys(wording))]);
    const kept = [...now.current].filter(([name, wording]) => !asked.has(name) || before.get(name) !== wording);
    const next = new Map([...found, ...kept]);
    const isSame = next.size === now.current.size && [...next].every(([name, wording]) => JSON.stringify(now.current.get(name)) === JSON.stringify(wording));
    if (!isSame) put(next);
    return now.current;
  };
  const latest = useRef(fresh);
  useEffect(() => {
    latest.current = fresh;
  });
  useEffect(() => {
    const look = () => void (document.visibilityState === "visible" && latest.current());
    window.addEventListener("focus", look);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.removeEventListener("focus", look);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return {
    words,
    learn,
    need,
    fresh,
    changed: (): ChangedWording[] => changedWordings(shown.current, new Map([...now.current].filter(([name]) => printed.current.has(name))), labelOf),
    agree: () => void (shown.current = new Map([...shown.current, ...now.current])),
  };
}
