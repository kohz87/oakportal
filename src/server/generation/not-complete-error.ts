import { ValidationError } from "@/lib/errors";

// Refuses to finalise a document with something open that a person may mean so, in words that name it. needs: the same, one by one, for the page to ask about (finalise-generated-action.ts).
export class NotCompleteError extends ValidationError {
  constructor(title: string, readonly needs: string[]) {
    super(title + " is not complete. " + needs.join(" ") + " Open it to finish it, or to finalise it as it is.");
  }
}
