import { ValidationError } from "@/lib/errors";

// A submit or a Continue refused because an info block that stops progress is showing. The message is the one the person
// reads on the page; the keys say which block.
export class FormStoppedError extends ValidationError {
  readonly stopKeys: string[];

  constructor(stopKeys: string[]) {
    super("You cannot go on while the message on this page shows.");
    this.stopKeys = stopKeys;
  }
}
