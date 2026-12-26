// What the settings of a numbered section say of its heading, in one line. heading: the one that stands over its words now, "" for none; it started as the section's name, but is words of its own since.
export function headingNote(name: string, heading: string): string {
  const [title, printed] = [name, heading].map((text) => text.replace(/\s+/g, " ").trim());
  if (!printed) return "Its name is not printed. It prints only its wording.";
  return printed.toUpperCase() === title!.toUpperCase() ? "Its name is printed as its heading." : "It prints the heading “" + printed + "”, not its name.";
}
