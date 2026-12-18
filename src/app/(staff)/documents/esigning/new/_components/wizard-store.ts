// The shared state the wizard's step hooks read and write. Types only; the hooks live in use-step-*.ts.
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { WizardState } from "../_lib/wizard-types";

export interface WizardStore {
  state: WizardState;
  setState: Dispatch<SetStateAction<WizardState>>;
  update(patch: Partial<WizardState>): void;
  latest: MutableRefObject<WizardState>;
  left: MutableRefObject<boolean>;
  busy: string | null;
  setBusy(v: string | null): void;
  setError(v: string | null): void;
  /** Records what the server now holds; a function reads the last recorded state. */
  markSaved(patch: Partial<WizardState> | ((saved: WizardState) => Partial<WizardState>)): void;
  /** Sends a title through the one title queue; false when it was refused or could not be sent. */
  saveTitle(envelopeId: string, title: string): Promise<boolean>;
  /** Notes that a save was refused or could not be sent, until something is saved. */
  failSave(): void;
}
