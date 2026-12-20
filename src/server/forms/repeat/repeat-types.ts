export interface RepeatSettings {
  minItems: number;
  maxItems: number | null;
  addLabel: string;
  itemLabel: string | null;
  total: {
    fieldKey: string;
    label: string;
    suffix: string;
    target: number | null;
  } | null;
}

export interface SectionField {
  key: string;
  type: string;
  inputType?: string | null;
  label?: string | null;
  validation?: unknown;
  condition?: unknown;
}

export interface RepeatSection<F extends SectionField = SectionField> {
  start: F;
  end: F | null;
  startIndex: number;
  endIndex: number;
  fields: F[];
  settings: RepeatSettings;
}
