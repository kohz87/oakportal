export interface PartyRowProps {
  /** The row's place in its section; it is part of every field name and of the error keys. */
  position: number;
  /** What was typed before an error, by field name ("officers.0.name"). */
  values: Record<string, string> | undefined;
  errors: Record<string, string[]> | undefined;
}
