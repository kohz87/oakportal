import { ValidationError } from "@/lib/errors";

// The settings were stored but the renaming of received responses stopped part way, so the screens must be read again.
export class RenamingUnfinishedError extends ValidationError {
  constructor() {
    super("Saved, but not every response was renamed. Save again to finish.");
  }
}
