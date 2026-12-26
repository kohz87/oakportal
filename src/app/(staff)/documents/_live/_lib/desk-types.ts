import type { CompanyAnswer, CompanySource, PersonOrigin } from "@/lib/templates/company-answers/company-answer-types";
import type { LiveField, LivePerson } from "@/lib/live-doc/live-state-schema";
import type { Party } from "@/lib/templates/party/party-types";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import type { PickedValue } from "@/server/generation/live/picked-answer";
import type { ActionResult } from "../../../_shared/action-result";

// How a page asks the server about one person or fee that is picked: for a made document, or for one that is not made yet. Neither saves anything.
export type DeskReader = {
  answer: (key: string, answer: { person: string; origin?: PersonOrigin } | { fee: string }) => Promise<ActionResult<{ values: Record<string, PickedValue> }>>;
  person: (list: string, person: string) => Promise<ActionResult<{ people: LivePerson[] }>>;
};

// What the boxes beside a document need besides the document itself.
export type DeskAsks = {
  reader: DeskReader;
  /** The company's people and fees; null when they cannot be read, and the answer is typed. */
  source: CompanySource | null;
  /** The names of the people who set the values, by user id. */
  names: Readonly<Record<string, string>>;
  /** Where a value came from, in words, for a page that says it otherwise than a made document. Null: as there. */
  sourceText?: (key: string, field: LiveField) => string | null;
  /** What is wrong with a typed value, by its key. */
  problems?: Readonly<Record<string, string>>;
  /** The answer behind a person or fee question, where the page keeps it; else it is read from the document. */
  answerOf?: (key: string) => CompanyAnswer | undefined;
  /** People found by searching the contacts, by key, and what happens when another one is. */
  contacts?: Readonly<Record<string, Party>>;
  onFound?: (party: Party) => void;
};

// Puts new sections in the document, in this order of all its sections: null once they stand on the page, else why not, in words. numbered: one of them at least is a numbered
// resolution. The server reads the words of the library itself.
export type AddSections = (added: AddedSection[], order: string[], numbered: boolean) => Promise<string | null>;
