// One reusable option list offered to a choice question.
export interface FormPresetOption {
  id: string;
  name: string;
  optionCount: number;
  builtInKey?: string | null;
}
