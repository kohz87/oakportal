// The result of a template or partial form action. Errors are shown as text; no stack traces.
// values echoes the submitted text fields after an error, so React's form reset does not lose them.
export type TemplateActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  values?: Record<string, string>;
  id?: string;
  savedAt?: string;
  // The automations that would stop by this publish; nothing was saved, and it is asked again with "sure".
  losing?: string[];
  // Something to look at after a save that worked, such as references to a section that was deleted.
  note?: string;
  // "draft" when the save kept an unpublished draft instead of publishing.
  saved?: "draft";
  // After a successful save: the version and draft time the next save of this page must carry.
  seen?: { version: number; draftSavedAt: string | null };
};
