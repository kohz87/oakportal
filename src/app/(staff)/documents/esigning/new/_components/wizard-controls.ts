import type { SignerInput } from "../_lib/add-signer";
import type { DocumentPickers, PickerCompany, PrefillSource } from "../_lib/picker-types";
import type { PickedDocument } from "../_lib/picked-document";
import type { CopyVisibility, WizardField, WizardSigner, WizardState, WizardStepNumber } from "../_lib/wizard-types";
import type { SendProblem } from "../actions/send-problem";
import type { CompanyChoice, UploadProgress } from "./use-step-documents";

// Everything the step components may do. The hook in use-wizard-controls.ts implements it.
export interface WizardControls {
  state: WizardState;
  pickers: DocumentPickers;
  busy: string | null;
  /** A title save is running. The header note counts it; the controls do not wait for it. */
  savingTitle: boolean;
  /** The title on screen is not the one stored for this draft. */
  titleUnsaved: boolean;
  error: string | null;
  problems: SendProblem[];
  // Things to check before sending that do not stop it (text that cannot be printed).
  warnings: string[];
  checked: boolean;
  prefill: PrefillSource | null;
  update: (patch: Partial<WizardState>) => void;
  setError: (message: string | null) => void;
  /** Something on screen differs from what the server has, or is typed and not added. */
  dirty: boolean;
  /** Something is typed in a form and not added yet. */
  hasPending: boolean;
  setPending: (key: string, on: boolean) => void;
  addSigners: (inputs: SignerInput[]) => void;
  /** Changes one signer as the list is now, for an answer that arrives after other changes. */
  editSigner: (signerId: string, patch: Partial<WizardSigner>) => void;
  /** Saves every unsaved part, then leaves. A failure stays on the page. */
  saveAndExit: () => Promise<void>;
  uploadProgress: UploadProgress | null;
  moveDocument: (from: number, to: number) => Promise<void>;
  /** A company change that waits for an answer: documents of another company are in the envelope. */
  companyChoice: CompanyChoice | null;
  confirmCompany: (remove: boolean) => Promise<void>;
  cancelCompany: () => void;
  /** Said under the company when the first document set it. */
  note: string | null;
  addPicked: (pick: PickedDocument, adoptCompany?: boolean) => Promise<boolean>;
  /** Adds the PDFs one after the other; uploadFailures then holds one line for each file that was not added. */
  uploadFiles: (files: File[]) => Promise<void>;
  uploadFailures: string[];
  /** Copies the picked SharePoint PDFs into the envelope. */
  addFromSharePoint: (items: { id: string; name: string }[]) => Promise<void>;
  removeDocument: (envelopeDocumentId: string) => Promise<void>;
  changeCompany: (company: PickerCompany | null) => Promise<void>;
  /** Saves a new title on a saved draft. */
  renameTitle: (title: string) => Promise<void>;
  setVisibility: (envelopeDocumentId: string, visibility: CopyVisibility) => Promise<void>;
  goTo: (step: WizardStepNumber) => void;
  stepTo: (step: WizardStepNumber) => Promise<void>;
  nextFromSigners: () => Promise<void>;
  setFields: (fields: WizardField[], save: boolean) => void;
  // Undo after Delete. False when the field can no longer be put back (the person moved on, or its document or signer went).
  restoreDeleted: (field: WizardField, index: number) => boolean;
  /** The fields as the last edit left them, for handlers that run before the next render. */
  latestFields: () => WizardField[];
  // Undo and redo of field edits on step 3; the history empties when the step changes.
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  autoPlace: () => Promise<void>;
  nextFromFields: () => Promise<void>;
  nextFromDelivery: () => Promise<void>;
  send: () => Promise<void>;
}
