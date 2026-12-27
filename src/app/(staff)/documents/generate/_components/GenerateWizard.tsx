"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead, Stepper, UnsavedChangesGuard, useToast, type StepperStep } from "@/components/ui";
import { useFocusHeadingAfterBack } from "@/components/ui/use-focus-heading-after-back";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import type { GoneTemplate } from "@/lib/templates/gone/gone-templates-text";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { batchCountText } from "../_lib/batch-count-text";
import { beforeGenerateText } from "../_lib/before-generate-text";
import { chooseTemplates } from "../_lib/choose-templates";
import { companyLimitProblem } from "../_lib/company-limit-problem";
import { batchAddress } from "../_lib/batch-address";
import type { DocumentAt } from "../_lib/document-at";
import type { DocumentPlace, SoughtPlace } from "../_lib/document-place";
import { documentOpen } from "../_lib/document-open";
import type { DraftClash } from "../_lib/draft-clash-result";
import { envelopeHref } from "../_lib/envelope-href";
import { lostWith } from "../_lib/lost-with";
import { masterFieldKeys } from "../_lib/master-field-keys";
import { newSendKey } from "../_lib/new-send-key";
import { openingState } from "../_lib/opening-state";
import { setupBlockers } from "../_lib/setup-blockers";
import { toggleCompany } from "../_lib/toggle-company";
import { toggleId } from "../_lib/toggle-id";
import { useBatchDraft } from "../_lib/use-batch-draft";
import { useBatchEnvelopes } from "../_lib/use-batch-envelopes";
import { useCreateBatch } from "../_lib/use-create-batch";
import { useLatest } from "../_lib/use-latest";
import { useLookAgain } from "../_lib/use-look-again";
import { useReadAhead } from "../_lib/use-read-ahead";
import { useToldStop } from "../_lib/use-told-stop";
import { useSetupDocuments } from "../_lib/use-setup-documents";
import { useSlowRun } from "../_lib/use-slow-run";
import { useDraftAddress } from "../_lib/use-draft-address";
import { draftLeftOut } from "../_lib/draft-left-out";
import { whatStops } from "../_lib/what-stops";
import { wizardStateFromDraft } from "../_lib/wizard-draft-state";
import type { WizardCompany, WizardPreset, WizardState, WizardTemplate } from "../_lib/wizard-types";
import { BatchResultCard } from "./BatchResultCard";
import { CompanyChecks } from "./CompanyChecks";
import { DraftClashNotice } from "./DraftClashNotice";
import { DiscardBatchDraftButton } from "./DiscardBatchDraftButton";
import { FillStep } from "./FillStep";
import { RemoveWordingDialog } from "./RemoveWordingDialog";
import { WizardCompanyStep } from "./WizardCompanyStep";
import { SetupNotice } from "./SetupNotice";
import { WizardNav, type WizardNavProps } from "./WizardNav";
import { WizardStop } from "./WizardStop";
import { WizardTemplateStep } from "./WizardTemplateStep";

export interface GenerateWizardProps {
  templates: WizardTemplate[];
  presets: WizardPreset[];
  companies: WizardCompany[];
  /** A template chosen on the templates list (?template=); it starts ticked. */
  initialTemplateId?: string;
  /** A company chosen elsewhere (?companyId=); it starts ticked. */
  initialCompanyId?: string;
  userId?: string | null;
  /** The company of the top bar; it starts picked too, but can be another batch's. */
  barCompanyId?: string;
  /** This person may make envelopes, so the documents can go on to e-signing once they are made. */
  canSend?: boolean;
  /** An AI connector places the boxes of a document without signature blocks. */
  aiOn?: boolean;
  /** This person may start a service agreement. */
  canStartAgreement?: boolean;
  /** The document the page opens at (?at=). */
  initialAt?: DocumentAt;
  /** Told the id of the draft the batch is kept in. */
  onDraft?: (id: string | null) => void;
  /** A draft being gone on with (?draft=): its saved choices, its id, when it was saved, and its templates that cannot be used any more. */
  resume?: { id: string; savedAt: string; state: Parameters<typeof wizardStateFromDraft>[0]; gone?: GoneTemplate[] };
  /** What the browser tab kept because it could not be saved: it goes on from there. clash: its draft moved on, or went, meanwhile. */
  kept?: { state: Parameters<typeof wizardStateFromDraft>[0]; clash: DraftClash | null };
}

// The batch in steps: choose the documents, choose the companies, and fill in and edit every document as it will be. Generate makes them, and then their envelopes can be made in
// e-signing. Nothing is made before that.
export function GenerateWizard({ templates, presets, companies, initialTemplateId, initialCompanyId, barCompanyId, userId = null, canSend = false, aiOn = false, canStartAgreement = false, initialAt, onDraft, resume, kept }: GenerateWizardProps) {
  const [opened] = useState(() => openingState({ templateId: initialTemplateId, companyId: initialCompanyId, barCompanyId }, templates));
  const [onServer] = useState<WizardState>(() => (resume ? { sendKey: "draft-" + resume.id, ...wizardStateFromDraft(resume.state, templates, companies) } : opened));
  const { value: state, latest, change } = useLatest<WizardState>(() => (kept ? { ...onServer, ...wizardStateFromDraft(kept.state, templates, companies) } : onServer));
  const [leftOut, setLeftOut] = useState(() => (resume || kept ? draftLeftOut((kept ?? resume)!.state, templates, companies, resume?.gone) : null));
  const [wanted, setWanted] = useState<DocumentAt | null>(initialAt ?? null);
  const [sought, setSought] = useState<SoughtPlace | null>(null);
  const [removing, setRemoving] = useState<{ names: string[]; go: () => void } | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  // stopped: the documents are being made, or were, which takes the draft away: nothing is saved any more.
  const [stopped, setStopped] = useState(false);
  const newest = useRef(latest);
  const [start] = useState({ state: onServer, resumed: resume ? { id: resume.id, savedAt: resume.savedAt } : null });
  const draft = useBatchDraft({ state, latest, newest, opened: start.state, resumed: start.resumed, clashed: kept?.clash, userId, auto: !stopped && state.templateIds.length > 0 && (state.step > 1 || start.resumed !== null), onLeft: () => router.refresh(), onBehind: () => loadNewer() });
  const { draftId, clash } = draft;

  const update = (patch: Partial<WizardState>) => void change((now) => ({ ...now, ...patch }));
  const chosenTemplates = state.templateIds.flatMap((id) => templates.filter((template) => template.id === id));
  const templateName = (id: string) => templates.find((template) => template.id === id)?.name ?? "This document";
  const companyName = (id: string) => companies.find((company) => company.id === id)?.name ?? "This company";
  // A person or a fee is asked company by company; everything else once for the batch.
  const specs = new Map(mergeFieldSpecs(chosenTemplates.map((template) => template.fieldSpecs)).map((spec) => [spec.key, spec]));
  const { shared } = splitCompanyQuestions(masterFieldKeys(chosenTemplates).flatMap((key) => specs.get(key) ?? []));
  const count = state.templateIds.length * state.companyIds.length;
  const limitProblem = companyLimitProblem(state.companyIds.length, state.templateIds.length);
  const ready = count > 0 && limitProblem === null;
  const at: DocumentAt | null = ready
    ? { companyId: state.companyIds.find((id) => id === wanted?.companyId) ?? state.companyIds[0]!, templateId: state.templateIds.find((id) => id === wanted?.templateId) ?? state.templateIds[0]! }
    : null;
  useDraftAddress(draftId, state.step === 3 ? at : null, onDraft);
  // Somebody chose another document by themselves, or asked for a place in one.
  const show = (to: DocumentAt) => {
    setSought(null);
    setWanted(to);
  };
  const goToPlace = (to: DocumentPlace) => {
    setWanted(to);
    setSought((last) => ({ ...to, n: (last?.n ?? 0) + 1 }));
  };
  const { told, tell } = useToldStop(state, latest);

  const [started, setStarted] = useState(false);
  const documents = useSetupDocuments({ state, latest, change, keys: shared.map((spec) => spec.key), companyId: state.step === 3 && !started ? (at?.companyId ?? null) : null, onSettled: draft.absorb });
  const batch = useCreateBatch({
    latest,
    change,
    documents,
    at,
    draft: async () => {
      const seen = await draft.toStart();
      setStopped(true);
      return seen;
    },
    canSend,
    templateName,
    companyName,
    questionLabel: (templateId, key) => templates.find((template) => template.id === templateId)?.fieldSpecs.find((spec) => spec.key === key)?.label ?? ruleFieldLabel(key),
    onShow: show,
    tell,
    onStarted: () => {
      draft.dropCopy();
      setStarted(true);
    },
    onStopped: (behind) => {
      if (behind) draft.stop(behind);
      setStopped(false);
    },
  });
  const running = batch.phase === "running";
  const finished = batch.phase === "finished";
  const envelopes = useBatchEnvelopes(batch);
  const busy = batch.phase === "checking" || running || envelopes.busy;
  const isChecked = ready && state.step > 1 && !busy && !started;
  useReadAhead({ documents, companyIds: state.companyIds, first: state.step === 3 ? (at?.companyId ?? null) : null, active: isChecked });
  useLookAgain(documents, state.companyIds, isChecked);
  const slow = useSlowRun(running, (batch.rows ?? []).map((row) => row.status).join(","));

  useEffect(() => {
    newest.current = documents.keepWording;
  });
  // A draft that failed can still be tried again with the words written in it, which are nowhere else.
  const unmade = finished && (batch.rows ?? []).some((row) => row.status !== "GENERATED" && state.wording[row.companyId]?.[row.templateId] !== undefined);

  function goTo(step: WizardState["step"]) {
    if (step === latest().step) return;
    documents.keepWording();
    setSought(null);
    // The batch gets its name before anybody can copy the page at the last step. A saved draft from before this has the draft's.
    change((now) => ({ ...now, step, ...(step !== 3 || now.sendKey ? {} : { sendKey: draftId ? "draft-" + draftId : newSendKey() }) }));
    window.scrollTo({ top: 0 });
  }
  const { areaRef, wentBack, wentNext } = useFocusHeadingAfterBack(state.step, false);
  const back = () => {
    wentBack();
    goTo(state.step === 3 ? 2 : 1);
  };
  const next = () => {
    wentNext();
    goTo(state.step === 1 ? 2 : 3);
  };
  // The envelope of a batch with one company opens at once; of several there is a list.
  const makeEnvelopes: typeof envelopes.make = async (ids, how) => {
    const done = await envelopes.make(ids, how);
    const only = state.companyIds.length === 1 ? done?.[state.companyIds[0]!] : null;
    if (only?.status === "ready" && only.envelopeId && !only.message) router.push(envelopeHref(only.envelopeId));
    return done;
  };

  // Two windows had this draft, and the other was first (DraftClashNotice). The page is read again once nothing here is kept any more.
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (reading) window.location.reload();
  }, [reading]);
  function loadNewer() {
    setStopped(true);
    setReading(true);
  }
  function keepMine() {
    documents.keepWording();
    draft.forget();
    update({ sendKey: newSendKey() });
    toast("Kept as a new draft.");
  }

  async function saveAndExit() {
    if (!(await draft.save(documents.keepWording()))) return;
    toast("Draft saved. It is in the list of documents.");
    router.push("/documents/generated");
  }

  // A new agreement is a page of its own. The batch is kept first, and the way back names it with the document on the screen, which is read again there.
  async function startAgreement(companyId: string) {
    if (clash) return void toast("Choose above which draft goes on.");
    if (!(await draft.save(documents.keepWording()))) return;
    const back = batchAddress(draft.idNow()!, state.step === 3 && at ? { ...at, companyId } : null);
    router.push("/money/agreements/new?" + new URLSearchParams({ companyId, back }).toString());
  }

  const onStartAgreement = canStartAgreement ? (companyId: string) => void startAgreement(companyId) : null;

  function discarded() {
    setStopped(true);
    draft.forget();
    toast("Draft discarded");
    router.replace("/documents/generate", { scroll: false });
  }

  // Takes documents out of the batch, or puts others in. What somebody wrote in one that goes is asked about first.
  function choose(next: (now: WizardState) => WizardState) {
    const now = documents.keepWording();
    const after = next(now);
    const goes = (one: DocumentAt) => !after.templateIds.includes(one.templateId) || !after.companyIds.includes(one.companyId);
    const go = () => {
      documents.forget(goes);
      change(next);
    };
    const names = lostWith(now, goes, (one) => templateName(one.templateId) + " for " + companyName(one.companyId));
    if (names.length > 0) setRemoving({ names, go });
    else go();
  }

  const made = batch.rows !== null;
  const steps: StepperStep[] = [
    { n: 1, label: "Documents", disabled: busy || made, disabledReason: "The documents are made" },
    { n: 2, label: "Companies", disabled: busy || made || state.templateIds.length === 0, disabledReason: made ? "The documents are made" : "Add a document first" },
    { n: 3, label: "Fill in and edit", disabled: !ready || (state.step !== 3 && busy) },
  ];

  const { main, nav }: { main: ReactNode; nav: Pick<WizardNavProps, "onBack" | "reason" | "stop" | "info" | "primary"> | null } = (() => {
    // Afterwards there is no step to go back to or on to: what comes next is in the head of the card.
    if (batch.rows) {
      return {
        main: <BatchResultCard rows={batch.rows} slow={slow} finished={finished} batchId={batch.batchId} unopened={batch.unopened} onRetry={(row) => void batch.retry(row)} onRenew={batch.renew} envelopes={canSend ? { rows: envelopes.rows, busy: envelopes.busy, make: (ids, how) => void makeEnvelopes(ids, how), aiOn } : null} />,
        nav: null,
      };
    }
    if (state.step === 1) {
      return {
        main: (
          <WizardTemplateStep
            templates={templates}
            presets={presets}
            selectedIds={state.templateIds}
            category={state.category}
            query={state.query}
            onToggle={(id) => choose((now) => chooseTemplates(now, toggleId(now.templateIds, id)))}
            onPreset={(ids) => choose((now) => chooseTemplates(now, ids.filter((id) => templates.some((template) => template.id === id))))}
            onCategory={(category) => update({ category })}
            onQuery={(query) => update({ query })}
          />
        ),
        nav: {
          reason: state.templateIds.length === 0 ? "Add at least one document to continue." : null,
          info: batchCountText(1, chosenTemplates.length, 0),
          primary: { label: "Next: companies", shortLabel: "Next", onClick: next },
        },
      };
    }
    if (state.step === 2 || !at) {
      return {
        main: (
          <WizardCompanyStep
            companies={companies}
            selectedIds={state.companyIds}
            query={state.companyQuery}
            templateCount={state.templateIds.length}
            onToggle={(id) => choose((now) => toggleCompany(now, id))}
            onQuery={(companyQuery) => update({ companyQuery })}
            checks={
              ready ? (
                <CompanyChecks
                  state={state}
                  documents={documents}
                  companyName={companyName}
                  templateName={templateName}
                  onStart={onStartAgreement}
                  onGo={(to) => {
                    next();
                    goToPlace(to);
                  }}
                />
              ) : null
            }
          />
        ),
        nav: {
          onBack: back,
          reason: state.companyIds.length === 0 ? "Add at least one company to continue." : limitProblem,
          info: batchCountText(2, chosenTemplates.length, state.companyIds.length),
          primary: { label: "Next: fill in and edit", shortLabel: "Next", onClick: next },
        },
      };
    }
    // All that stands in the way is said in the bar, and nowhere else: first what the last press of Generate was answered with, then what the page knows itself.
    const { reason, stop, blocks } = whatStops({ told, blockers: setupBlockers(state, documents.companies, { company: companyName, template: templateName }), isClashed: clash !== null, isBusy: busy, companies: state.companyIds.map(companyName) });
    const to = stop?.to;
    const all = state.companyIds.flatMap((companyId) => state.templateIds.map((templateId) => ({ companyId, templateId })));
    const open = all.flatMap((one) => documentOpen(state, documents.companies[one.companyId], one) ?? []);
    return {
      main: <FillStep at={at} onAt={show} sought={sought} onGo={goToPlace} onStartAgreement={onStartAgreement} state={state} latest={latest} change={change} documents={documents} templateName={templateName} companyName={companyName} userId={userId} busy={busy} />,
      nav: {
        onBack: busy ? undefined : back,
        reason,
        stop: stop && { said: <WizardStop text={stop.text} short={stop.short} more={stop.more} onGo={to ? () => goToPlace(to) : undefined} alert={stop.isTold} />, blocks },
        info: busy ? "Checking everything once more…" : beforeGenerateText({ documents: count, open, unopened: all.filter((one) => documents.viewOf(one).view === "new").length }),
        primary: { label: busy ? "Checking…" : "Generate", shortLabel: busy ? "Checking…" : "Generate", onClick: () => void batch.create(), disabled: busy },
      },
    };
  })();

  return (
    <>
      {/* While drafts are being made, leaving or reloading would cut the batch short. A link keeps what was typed last by itself. */}
      <UnsavedChangesGuard dirty={busy || unmade || (!stopped && draft.isUnsaved && state.step > 1) || (draft.failed && !reading)} isDirtyNow={() => !stopped && state.step > 1 && draft.isUnsavedNow()} dialog={!slow && (busy || unmade || draft.failed)} />
      <PageHead
        // From step 2 on the bar at the foot has its own Back: one Back only.
        back={state.step === 1 ? "/documents/generated" : undefined}
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title="Generate documents"
        subtitle={made ? undefined : state.step === 1 ? "Choose the documents" : state.step === 2 ? "Choose who they are for" : (state.companyIds.length === 1 ? companyName(state.companyIds[0]!).replace(/\.?$/, ". ") : "") + "Fill in the documents as they will be, and change any wording."}
      />
      <div className="steps-line">
        <Stepper steps={steps} current={state.step} onStep={(step) => goTo(step as WizardState["step"])} />
      </div>
      {clash && !made ? <DraftClashNotice clash={clash} busy={busy || reading} onNewer={loadNewer} onMine={keepMine} /> : null}
      {leftOut && !made ? (
        <SetupNotice action="OK" onAction={() => setLeftOut(null)}>
          {leftOut}
        </SetupNotice>
      ) : null}
      <section aria-label="Batch steps" ref={areaRef} className="gen-area">
        {main}
      </section>
      <RemoveWordingDialog
        names={removing?.names ?? []}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          removing?.go();
          setRemoving(null);
        }}
      />
      {nav ? (
        <WizardNav
          {...nav}
          note={draft.note}
          noteFailed={draft.failed}
          discard={draftId && !clash ? <DiscardBatchDraftButton draftId={draftId} disabled={busy} onDiscarded={discarded} /> : null}
          saveExit={{
            onClick: saveAndExit,
            disabled: busy || clash !== null || state.templateIds.length === 0,
            title: clash ? "Choose above which draft goes on" : state.templateIds.length === 0 ? "Add a document first, then save the draft." : undefined,
          }}
        />
      ) : null}
    </>
  );
}
