// The text of one choice as one line in the builder's choices box: runs of spaces or line breaks become one space.
export function choiceEditorLabel(label: string): string {
  return label.replace(/\s+/g, " ").trim();
}
