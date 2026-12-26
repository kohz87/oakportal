// What a clearing is worked out from: read once for the page, and again under the locks. Ids only join these lists; names are for the screen.
export type ClearTemplate = {
  id: string;
  name: string;
  category: string;
  isActive: boolean;
  word: boolean;
  /** Every section it prints, by id: the ones its text names, the ones inside those, and its standard resolutions. */
  prints: string[];
  /** Why it always stays, in plain words; null when a person decides. */
  lock: string | null;
  /** Why it is ticked to begin with, in plain words: it may be an engagement letter, by its name or because its Word file cannot be read. Null for the others. */
  suggested: string | null;
};

export type ClearSection = {
  id: string;
  name: string;
  category: string;
  /** The sections inside it, however deep, by id. */
  prints: string[];
  /** Why a clearing always leaves it; null when a person decides. */
  lock: string | null;
  /** The services on offer that have it as their scope of work: it cannot go while they do. */
  scopeOf: string[];
};

export type ClearFacts = {
  templates: ClearTemplate[];
  sections: ClearSection[];
  presets: { id: string; name: string; templateIds: string[] }[];
  /** The templates of each saved draft of a batch, whoever's it is: counted, never named. */
  drafts: string[][];
  /** name is null for somebody who may not see automations. */
  automations: { id: string; name: string | null; on: boolean; templateId: string }[];
  /** The template of each document still to be made by an automation run under way. */
  runs: string[];
};

export type RecordIds = { templateIds: string[]; sectionIds: string[] };
