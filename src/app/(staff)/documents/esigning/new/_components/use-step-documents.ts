"use client";

import { useState } from "react";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { addDocumentAction } from "../actions/add-document-action";
import { addSharePointDocumentsAction } from "../actions/add-sharepoint-documents-action";
import { removeDocumentAction } from "../actions/remove-document-action";
import { setDocumentOrderAction } from "../actions/set-document-order-action";
import { updateDraftCompanyAction } from "../actions/update-draft-company-action";
import { uploadDocumentAction } from "../actions/upload-document-action";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { documentsOfOtherCompanies } from "../_lib/documents-of-other-companies";
import { moveDocument as reorderDocuments } from "../_lib/move-document";
import type { PickedDocument } from "../_lib/picked-document";
import type { PickerCompany } from "../_lib/picker-types";
import { stripExtension } from "../_lib/strip-extension";
import { uploadFilesInTurn } from "../_lib/upload-files-in-turn";
import type { WizardDocument, WizardField, WizardSigner, WizardState } from "../_lib/wizard-types";
import type { WizardStore } from "./wizard-store";

export interface StepDocumentsDeps {
  resumeWith(envelopeId: string): void;
}

// A company change that needs an answer first: these documents belong to the company being left.
export interface CompanyChoice {
  company: PickerCompany | null;
  documents: WizardDocument[];
}

export interface UploadProgress {
  done: number;
  total: number;
  name: string;
}

// Step 1: adds, removes, re-orders and moves documents, and changes the company. Each change is saved to the draft first.
export function useStepDocuments(store: WizardStore, deps: StepDocumentsDeps) {
  const [uploadFailures, setUploadFailures] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [companyChoice, setCompanyChoice] = useState<CompanyChoice | null>(null);

  // Applies a change to the newest state at once (so the next change in the same tick sees it) and to the rendered state.
  function commit(change: (state: WizardState) => WizardState): void {
    store.latest.current = change(store.latest.current);
    store.setState((previous) => change(previous));
  }

  // Officer links go where the server cleared them, and from unsaved signers that came from an officer (the server clears those on save).
  function clearOfficerLinks(signers: WizardSigner[], clearedIds: readonly string[]): WizardSigner[] {
    return signers.map((signer) =>
      clearedIds.includes(signer.id) || (signer.id.startsWith("new-") && signer.officerId !== null)
        ? { ...signer, contactId: null, officerId: null }
        : signer,
    );
  }

  // Puts a document the server has just added into the wizard. When it created the draft, `stored` is the title the server
  // was given; a title typed while the file was on its way is then saved over it.
  function adopt(envelopeId: string, document: WizardDocument, companyId: string | null, companyName: string | null, stored: string, placed: WizardField[] = []) {
    const before = store.latest.current;
    const created = before.envelopeId === null;
    // A draft saved with only a company still has the placeholder title: its first document names it, as for a new one.
    const unnamed = !created && before.documents.length === 0 && before.title === defaultEnvelopeTitle([]);
    const named = defaultEnvelopeTitle([document.name]);
    commit((state) => ({
      ...state,
      envelopeId,
      companyId,
      companyName,
      title: unnamed ? named : state.title.trim() ? state.title : stored,
      documents: [...state.documents, document],
      fields: [...state.fields, ...placed],
    }));
    store.markSaved((saved) => ({
      documents: store.latest.current.documents,
      fields: [...saved.fields, ...placed],
      ...(created ? { envelopeId, companyId, companyName, title: stored } : {}),
    }));
    deps.resumeWith(envelopeId);
    if (unnamed || (created && store.latest.current.title.trim() !== stored)) void store.saveTitle(envelopeId, store.latest.current.title);
  }

  async function addPicked(pick: PickedDocument, adoptCompany = false): Promise<boolean> {
    const { state } = store;
    // An ad hoc envelope takes the company of its first document on, and says so.
    const takesCompany = pick.companyId !== null && (adoptCompany || (state.documents.length === 0 && state.companyId === null));
    store.setBusy("add");
    store.setError(null);
    setUploadFailures([]);
    setNote(null);
    const companyId = takesCompany ? pick.companyId : state.companyId;
    const companyName = takesCompany ? pick.companyName : state.companyName;
    if (takesCompany && state.envelopeId && state.companyId !== pick.companyId) {
      const changed = await updateDraftCompanyAction({ envelopeId: state.envelopeId, companyId: pick.companyId });
      if (!changed.ok) {
        store.setBusy(null);
        store.setError(changed.error);
        return false;
      }
      const cleared = changed.clearedRecipientIds;
      commit((previous) => ({ ...previous, companyId, companyName, signers: clearOfficerLinks(previous.signers, cleared) }));
      store.markSaved((saved) => ({ companyId, companyName, signers: clearOfficerLinks(saved.signers, cleared) }));
    }
    const result = await addDocumentAction({
      envelopeId: state.envelopeId,
      companyId,
      source: pick.source,
      documentId: pick.id,
      name: pick.name,
      title: state.title,
    });
    store.setBusy(null);
    if (!result.ok) {
      store.setError(result.error);
      if (result.envelopeId) deps.resumeWith(result.envelopeId);
      return false;
    }
    adopt(
      result.envelopeId,
      {
        envelopeDocumentId: result.envelopeDocumentId,
        name: stripExtension(pick.name),
        pageCount: result.pageCount,
        hash: result.hash,
        sourceLabel: pick.source === "VAULT" ? "Document vault" : "Generated",
        sourceId: pick.id,
        visibility: "EVERYONE",
        companyId: pick.companyId,
      },
      companyId,
      companyName,
      state.title.trim() || defaultEnvelopeTitle([pick.name]),
      result.placed,
    );
    if (takesCompany && companyName) setNote("Company set to " + shortCompanyName(companyName) + ", from the first document.");
    return true;
  }

  async function uploadFiles(files: File[]): Promise<void> {
    const { state } = store;
    store.setError(null);
    setUploadFailures([]);
    store.setBusy("upload");
    const failures = await uploadFilesInTurn({
      files,
      envelopeId: state.envelopeId,
      companyId: state.companyId,
      title: state.title,
      upload: uploadDocumentAction,
      onDraft: deps.resumeWith,
      stopped: () => store.left.current,
      onProgress: (done: number, total: number, name: string) => setUploadProgress({ done, total, name }),
      onAdded: (added) =>
        adopt(
          added.envelopeId,
          {
            envelopeDocumentId: added.envelopeDocumentId,
            name: stripExtension(added.name),
            pageCount: added.pageCount,
            hash: added.hash,
            sourceLabel: "Upload",
            sourceId: null,
            visibility: "EVERYONE",
            companyId: null,
          },
          state.companyId,
          state.companyName,
          state.title.trim() || defaultEnvelopeTitle([added.name]),
        ),
    });
    setUploadFailures(failures);
    setUploadProgress(null);
    store.setBusy(null);
  }

  async function addFromSharePoint(items: { id: string; name: string }[]): Promise<void> {
    const { state } = store;
    store.setBusy("add");
    store.setError(null);
    setUploadFailures([]);
    const result = await addSharePointDocumentsAction({
      envelopeId: state.envelopeId,
      companyId: state.companyId,
      title: state.title,
      itemIds: items.map((item) => item.id),
    });
    store.setBusy(null);
    if (!result.ok) {
      store.setError(result.error);
      if (result.envelopeId) deps.resumeWith(result.envelopeId);
      return;
    }
    for (const doc of result.added) {
      adopt(
        result.envelopeId,
        {
          envelopeDocumentId: doc.envelopeDocumentId,
          name: stripExtension(doc.name),
          pageCount: doc.pageCount,
          hash: doc.hash,
          sourceLabel: "SharePoint",
          sourceId: doc.itemId,
          visibility: "EVERYONE",
          companyId: null,
        },
        state.companyId,
        state.companyName,
        result.title,
      );
    }
    if (result.failed.length > 0) store.setError(result.failed.map((f) => f.name + ": " + f.error).join(" "));
  }

  // Takes a document out of the draft and out of the wizard. Returns the server's message when it refuses.
  async function dropDocument(envelopeId: string, envelopeDocumentId: string): Promise<string | null> {
    const result = await removeDocumentAction({ envelopeId, envelopeDocumentId });
    if (!result.ok) return result.error;
    commit((state) => ({
      ...state,
      documents: state.documents.filter((document) => document.envelopeDocumentId !== envelopeDocumentId),
      fields: state.fields.filter((field) => field.documentId !== envelopeDocumentId),
      // Step 3 starts at the first page again: the page and selection belonged to the old order.
      documentIndex: 0,
      page: 1,
      selectedFieldKey: null,
    }));
    // The server deleted the document's fields with it, so the record of what is stored drops them too.
    store.markSaved((saved) => ({ documents: store.latest.current.documents, fields: saved.fields.filter((field) => field.documentId !== envelopeDocumentId) }));
    return null;
  }

  async function removeDocument(envelopeDocumentId: string): Promise<void> {
    const envelopeId = store.state.envelopeId;
    if (!envelopeId) return;
    store.setBusy("remove");
    const error = await dropDocument(envelopeId, envelopeDocumentId);
    store.setBusy(null);
    if (error) store.setError(error);
  }

  // Saves the company on a draft (its officer links are cleared by the server), then removes the documents the person chose to remove.
  async function applyCompany(company: PickerCompany | null, toRemove: WizardDocument[]): Promise<void> {
    const { state } = store;
    const companyId = company?.id ?? null;
    const companyName = company?.name ?? null;
    store.setError(null);
    setNote(null);
    let cleared: string[] = [];
    if (state.envelopeId) {
      store.setBusy("company");
      const result = await updateDraftCompanyAction({ envelopeId: state.envelopeId, companyId });
      store.setBusy(null);
      if (!result.ok) return store.setError(result.error);
      cleared = result.clearedRecipientIds;
    }
    commit((previous) => ({ ...previous, companyId, companyName, signers: clearOfficerLinks(previous.signers, cleared) }));
    if (state.envelopeId) store.markSaved((saved) => ({ companyId, companyName, signers: clearOfficerLinks(saved.signers, cleared) }));
    for (const document of toRemove) {
      if (!state.envelopeId) break;
      store.setBusy("remove");
      const error = await dropDocument(state.envelopeId, document.envelopeDocumentId);
      store.setBusy(null);
      if (error) return store.setError(error);
    }
  }

  // Picks the company. When documents of another company are in the envelope, the person is asked first (see companyChoice).
  async function changeCompany(company: PickerCompany | null): Promise<void> {
    const { state } = store;
    const companyId = company?.id ?? null;
    if (companyId === state.companyId) return;
    const others = documentsOfOtherCompanies(state.documents, companyId);
    if (others.length > 0) return setCompanyChoice({ company, documents: others });
    await applyCompany(company, []);
  }

  async function confirmCompany(remove: boolean): Promise<void> {
    const choice = companyChoice;
    if (!choice) return;
    setCompanyChoice(null);
    await applyCompany(choice.company, remove ? choice.documents : []);
  }

  function cancelCompany(): void {
    setCompanyChoice(null);
  }

  // Moves one document: shown at once, saved as the whole order, and put back if the server refuses.
  async function moveDocument(from: number, to: number): Promise<void> {
    const { state } = store;
    const envelopeId = state.envelopeId;
    const after = reorderDocuments(state.documents, from, to);
    if (!envelopeId || after.every((document, index) => document === state.documents[index])) return;
    store.setBusy("order");
    store.setError(null);
    commit((previous) => ({ ...previous, documents: reorderDocuments(previous.documents, from, to), documentIndex: 0, page: 1, selectedFieldKey: null }));
    const putBack = () => commit((previous) => ({ ...previous, documents: state.documents }));
    const result = await setDocumentOrderAction({ envelopeId, envelopeDocumentIds: after.map((document) => document.envelopeDocumentId) }).catch((error: unknown) => {
      putBack();
      throw error;
    });
    store.setBusy(null);
    if (!result.ok) {
      putBack();
      return store.setError(result.error);
    }
    store.markSaved({ documents: store.latest.current.documents });
  }

  return {
    uploadFailures,
    setUploadFailures,
    uploadProgress,
    note,
    companyChoice,
    addPicked,
    uploadFiles,
    addFromSharePoint,
    removeDocument,
    changeCompany,
    confirmCompany,
    cancelCompany,
    moveDocument,
  };
}
