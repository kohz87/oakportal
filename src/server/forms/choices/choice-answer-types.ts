// One picked choice as the server reads it: the value, the Other text and the nested picks under it.
export interface ChoiceAnswerEntry {
  value: string;
  detailText: string;
  children: ChoiceAnswerEntry[];
}

// The stored shape (Oakcloud): a plain value, or an object when there is Other text or a nested pick.
export type StoredChoiceAnswer =
  | string
  | { value: string; detailText?: string; children?: StoredChoiceAnswer[] };

// A choice's wording for display: its value, its label and its nested choices.
export interface ChoiceLabelNode {
  value: string;
  label: string;
  childOptions?: readonly ChoiceLabelNode[];
}
