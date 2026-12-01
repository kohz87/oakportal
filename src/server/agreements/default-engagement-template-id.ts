// The template the new-agreement form starts on: the master services agreement, else an engagement letter, else the first template
// that can be used (its Word file is in place), else none. Templates that cannot be used yet are never the default.
const MASTER = /master services|\bmsa\b/i;
const ENGAGEMENT = /engagement/i;

export function defaultEngagementTemplateId(templates: readonly { id: string; name: string; usable: boolean }[]): string | null {
  const usable = templates.filter((template) => template.usable);
  const pick = usable.find((template) => MASTER.test(template.name)) ?? usable.find((template) => ENGAGEMENT.test(template.name)) ?? usable[0];
  return pick?.id ?? null;
}
