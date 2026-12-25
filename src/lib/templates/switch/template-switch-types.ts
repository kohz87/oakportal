import type { ConversionReport } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// use: an Oakportal version takes its Word template's place. replace: it takes the place of another version of that Word template. back: the Word template takes it again. on and off: nothing else changes.
export type TemplateSwitchKind = "use" | "replace" | "back" | "on" | "off";

// name is null when the person may not see automations. problems: what the template that would be on needs and the step does not give.
export type SwitchAutomation = { id: string; name: string | null; on: boolean; problems: string[] };

// Everything the dialog shows before a template is turned on or off, worked out on the server.
export type TemplateSwitchPlan = {
  kind: TemplateSwitchKind;
  // The template that will be on, or for "off" the one turned off.
  name: string;
  // The template it takes the place of; null for on and off.
  otherName: string | null;
  presets: string[];
  automations: SwitchAutomation[];
  // Automation runs under way that name the template being turned off. A run keeps the steps it started with.
  runs: number;
  // What the conversion from Word reported, when this template came from one.
  report: Pick<ConversionReport, "notes" | "words"> | null;
  // Why it cannot be done now; empty when it can.
  stops: string[];
  // Stands for all of the above but runs. The switch is refused when it no longer matches, so nothing moves that was not shown.
  stamp: string;
};
