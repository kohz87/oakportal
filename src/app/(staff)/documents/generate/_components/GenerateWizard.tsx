"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead, Stepper, UnsavedChangesGuard, useToast, type StepperStep } from "@/components/ui";
import { useFocusHeadingAfterBack } from "@/components/ui/use-focus-heading-after-back";
import { countNoun } from "@/lib/labels/count-noun";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { batchCountText } from "../_lib/batch-count-text";
import { chooseTemplates } from "../_lib/choose-templates";
import { companyLimitProblem } from "../_lib/company-limit-problem";
import type { DocumentAt } from "../_lib/document-at";
import { lostWith } from "../_lib/lost-with";
import { firstNotReady } from "../_lib/first-not-ready";
import { masterFieldKeys } from "../_lib/master-field-keys";
import { newSendKey } from "../_lib/new-send-key";
import { setupBlockers } from "../_lib/setup-blockers";
import { toggleCompany } from "../_lib/toggle-company";
import { toggleId } from "../_lib/toggle-id";
import { useBatchDraft } from "../_lib/use-batch-draft";
import { FILL_IN_FIRST, useCreateBatch } from "../_lib/use-create-batch";
import { useLatest } from "../_lib/use-latest";
import type { SendRow } from "../_lib/use-send-batch";
import { useSetupDocuments } from "../_lib/use-setup-documents";
import { useSignStep } from "../_lib/use-sign-step";
import { useSlowRun } from "../_lib/use-slow-run";
import { useWizardSession } from "../_lib/use-wizard-session";
import { wizardStateFromDraft } from "../_lib/wizard-draft-state";
import { INITIAL_WIZARD_STATE, type WizardCompany, type WizardPreset, type WizardState, type WizardTemplate } from "../_lib/wizard-types";
import { BatchResultCard } from "./BatchResultCard";
import { CompanySummaryCard } from "./CompanySummaryCard";
import { DiscardBatchDraftButton } from "./DiscardBatchDraftButton";
import { FillStep } from "./FillStep";
import { RemoveWordingDialog } from "./RemoveWordingDialog";
import { SendResultCard } from "./SendResultCard";
import { SignStep } from "./SignStep";
import { UnopenedDialog } from "./UnopenedDialog";
import { WizardCompanyStep } from "./WizardCompanyStep";
import { WizardDraftsCard, type DraftListItem } from "./WizardDraftsCard";
import { WizardNav, type WizardNavProps } from "./WizardNav";
import { WizardTemplateStep } from "./WizardTemplateStep";

export interface GenerateWizardProps {
  templates: WizardTemplate[];
  presets: WizardPreset[];
  companies: WizardCompany[];
  /** A template chosen on the templates list (?template=); it starts ticked. */
  initialTemplateId?: string;
  /** A company chosen elsewhere (?companyId=); it starts ticked. */
  initialCompanyId?: string;
  /** "userId:workspaceId", the key the batch is kept under in the browser tab. */
  sessionScope: string;
  userId?: string | null;
  /** This person may make envelopes and send them. Without it there is no step 3, only Save as drafts. */
  canSend?: boolean;
  /** Email is not set up here, so signing links are copied by hand. */
  mailOff?: boolean;
  /** The person's saved drafts, for the Saved drafts card. */
  savedDrafts?: DraftListItem[];
  /** True when the person has an older draft than the ones listed. */
  hasOlderDrafts?: boolean;
  /** A draft being resumed (?draft=): its saved choices and id. */
  resume?: { id: string; state: Parameters<typeof wizardStateFromDraft>[0] };
}

// The batch in steps: choose the documents and the companies, fill in and edit every document as it will be, and send them for signing or save them as drafts. Nothing is made before
// one of the two.
export function GenerateWizard({ templates, presets, companies, initialTemplateId, initialCompanyId, sessionScope, userId = null, canSend = false, mailOff = false, savedDrafts = [], hasOlderDrafts, resume }: GenerateWizardProps) {
  const [draftId, setDraftId] = useState<string | null>(resume?.id ?? null);
  const { value: state, latest, change } = useLatest<WizardState>(() => {
    if (resume) return wizardStateFromDraft(resume.state, templates, companies);
    const ready = templates.some((template) => template.id === initialTemplateId && !template.wordFileMissing && !template.wordNeeds?.length);
    return { ...INITIAL_WIZARD_STATE, templateIds: ready ? [initialTemplateId!] : [], companyIds: initialCompanyId ? [initialCompanyId] : [] };
  });
  const [wanted, setWanted] = useState<DocumentAt | null>(null);
  // The document "Next: signing" led to, because it has a blank.
  const [lead, setLead] = useState<{ at: DocumentAt; n: number } | null>(null);
  const [removing, setRemoving] = useState<{ names: string[]; go: () => void } | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  // A draft opened with Resume counts as saved as it stood when the page opened.
  const [resumedState] = useState(() => (resume ? state : null));
  const draft = useBatchDraft({ state, draftId, resumed: resumedState, onSaved: setDraftId, onGone: () => setDraftId(null) });

  const update = (patch: Partial<WizardState>) => void change((now) => ({ ...now, ...patch }));
  const chosenTemplates = state.templateIds.flatMap((id) => templates.filter((template) => template.id === id));
  const chosenCompanies = state.companyIds.flatMap((id) => companies.filter((company) => company.id === id));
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

  const [started, setStarted] = useState(false);
  const documents = useSetupDocuments({ state, latest, change, keys: shared.map((spec) => spec.key), companyId: state.step === 2 && !started ? (at?.companyId ?? null) : null, onSettled: draft.absorb });
  const batch = useCreateBatch({
    latest,
    documents,
    at,
    draftId,
    templateName,
    companyName,
    questionLabel: (templateId, key) => templates.find((template) => template.id === templateId)?.fieldSpecs.find((spec) => spec.key === key)?.label ?? ruleFieldLabel(key),
    onShow: (to, blank) => {
      if (latest().step !== 2) goTo(2);
      setWanted(to);
      setLead(blank ? (now) => ({ at: to, n: (now?.n ?? 0) + 1 }) : null);
    },
    onStarted: () => {
      // The saved draft is removed once the batch has started.
      setDraftId(null);
      setStarted(true);
    },
  });
  const running = batch.phase === "running";
  const finished = batch.phase === "finished";
  const sign = useSignStep({ state, latest, documents, batch, templateName, mailOff });
  const busy = batch.phase === "checking" || running || sign.busy;
  const slow = useSlowRun(running, (batch.rows ?? []).map((row) => row.status).join(","));

  // The batch is kept in this tab, so a refresh brings it back (unless the page was opened with a template, a company or a saved draft).
  const wouldLose = useWizardSession({
    scope: sessionScope,
    restore: !resume && !initialTemplateId && !initialCompanyId,
    resumeId: resume?.id,
    isUnsaved: draft.isUnsaved,
    started: running || finished,
    state,
    newest: documents.keepWording,
    draftId,
    templates,
    companies,
    onRestore: (kept, keptDraftId) => {
      change(() => kept);
      setDraftId(keptDraftId);
    },
  });
  // A draft that failed can still be tried again with the words written in it, which are nowhere else.
  const unmade = finished && (batch.rows ?? []).some((row) => row.status !== "GENERATED" && state.wording[row.companyId]?.[row.templateId] !== undefined);

  // A draft opened with Resume is saved again on every step change, so it stays up to date. A new batch is only saved by Save & Exit.
  function goTo(step: WizardState["step"]) {
    if (step === latest().step) return;
    documents.keepWording();
    setLead(null);
    // The batch gets its name before anybody can copy the page at the last step. A saved draft from before this has the draft's.
    const next = change((now) => ({ ...now, step, ...(step === 1 || now.sendKey ? {} : { sendKey: draftId ? "draft-" + draftId : newSendKey() }) }));
    window.scrollTo({ top: 0 });
    if (resume && draftId === resume.id) void draft.save(next);
  }
  const { areaRef, wentBack, wentNext } = useFocusHeadingAfterBack(state.step, false);
  const back = () => {
    wentBack();
    goTo(state.step === 3 ? 2 : 1);
  };
  const toSigning = async () => {
    if (latest().step === 1) goTo(2);
    if (!(await batch.readyToSend())) return;
    // The button is "Send" in the next step: the keyboard goes to the step's heading, not on to that.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    wentNext();
    goTo(3);
  };
  // The envelope of a batch with one company opens at once; of several there is a list.
  const openOnly = (row: SendRow | null | undefined) => {
    if (state.companyIds.length !== 1 || !row?.envelopeId) return;
    if (row.status === "draft") router.push("/documents/esigning/new?envelope=" + row.envelopeId);
    if (row.status === "sent") router.push("/documents/esigning/" + row.envelopeId);
    if (row.status === "sent" && row.message) toast(row.message);
  };
  const startSigning = async (go: boolean, sure = false) => openOnly((await sign.start(go, sure))?.[0]);
  const lookFirst = () => {
    const [first] = sign.ask ?? [];
    sign.stopAsking();
    if (first) setWanted({ companyId: first.companyId, templateId: first.templateId });
    goTo(2);
  };

  async function saveAndExit() {
    if (!(await draft.save(documents.keepWording()))) return;
    toast("Draft saved. Find it under Saved drafts on Generate documents.");
    router.push("/documents/generated");
  }

  function discarded() {
    setDraftId(null);
    documents.forget(() => true);
    change(() => INITIAL_WIZARD_STATE);
    toast("Draft discarded");
    router.replace("/documents/generate", { scroll: false });
    router.refresh();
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

  const steps: StepperStep[] = [
    { n: 1, label: "Company and documents", disabled: busy || finished, disabledReason: "The drafts are made" },
    { n: 2, label: "Fill in and edit", disabled: !ready || (state.step !== 2 && (busy || finished)) },
    ...(canSend ? [{ n: 3, label: "Send for signing", disabled: !ready || (state.step !== 3 && (busy || finished)) }] : []),
  ];

  const { main, nav }: { main: ReactNode; nav: Pick<WizardNavProps, "onBack" | "reason" | "info" | "second" | "primary"> | null } = (() => {
    // Afterwards there is no step to go back to or on to: what comes next is in the head of the card.
    if (sign.rows) return { main: <SendResultCard rows={sign.rows} busy={sign.busy} companyName={companyName} onAgain={async (row, how) => openOnly(await sign.again(row, how))} onLeave={sign.leave} onEmail={sign.setEmail} />, nav: null };
    if (batch.rows) return { main: <BatchResultCard rows={batch.rows} slow={slow} finished={finished && !sign.busy} batchId={batch.batchId} onRetry={(row) => void batch.retry(row)} />, nav: null };
    if (state.step === 1 || !at) {
      return {
        main: (
          <div className="gen-one">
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
            <div className="gen-main">
              <WizardCompanyStep
                companies={companies}
                selectedIds={state.companyIds}
                query={state.companyQuery}
                templateCount={state.templateIds.length}
                onToggle={(id) => choose((now) => toggleCompany(now, id))}
                onQuery={(companyQuery) => update({ companyQuery })}
              />
              <CompanySummaryCard companies={chosenCompanies} />
            </div>
          </div>
        ),
        nav: {
          reason: state.templateIds.length === 0 ? "Add at least one template to continue." : state.companyIds.length === 0 ? "Pick at least one company to continue." : limitProblem,
          info: batchCountText(chosenTemplates.length, chosenCompanies.length),
          primary: { label: "Next: fill in and edit", shortLabel: "Next", onClick: () => goTo(2) },
        },
      };
    }
    if (state.step === 3) {
      const { loading, sends, fix, line } = sign.summary;
      return {
        main: (
          <SignStep
            companies={chosenCompanies}
            companyId={at.companyId}
            onCompany={(companyId) => setWanted({ ...at, companyId })}
            plans={sign.plans}
            about={(templateId) => {
              const one = documents.companies[at.companyId]?.documents.find((known) => known.templateId === templateId);
              return one ? { title: one.title, view: documents.viewOf({ companyId: at.companyId, templateId }).view } : null;
            }}
            choices={sign.choices}
            onChoices={(signing) => update({ signing })}
            onOpenInEsigning={() => void startSigning(false)}
            held={sign.held}
            onHold={sign.hold}
            loading={loading}
            busy={busy}
          />
        ),
        nav: {
          onBack: busy ? undefined : back,
          reason: busy ? null : loading ? (sign.plans.failed ? "Not everything could be read yet." : "Finding who signs…") : fix ? (state.companyIds.length > 1 ? companyName(fix.companyId) + ": check" : "Check") + " the email of " + fix.name + "." : null,
          info: busy ? "Checking everything once more…" : line,
          primary:
            loading || sends.length > 0
              ? { label: busy ? "Checking…" : "Send " + countNoun(sends.length || count / state.templateIds.length, "envelope"), shortLabel: "Send", onClick: () => void startSigning(true), disabled: busy || draft.saving }
              : { label: "Open in e-signing", shortLabel: "Open in e-signing", onClick: () => void startSigning(false), disabled: busy || draft.saving },
        },
      };
    }
    const blockers = setupBlockers(state, documents.companies, companyName);
    const save = { label: "Save as drafts", shortLabel: "Save drafts", onClick: () => void batch.create(), disabled: busy || draft.saving };
    return {
      main: <FillStep at={at} onAt={(to) => { setLead(null); setWanted(to); }} lead={lead?.at.companyId === at.companyId && lead.at.templateId === at.templateId ? lead.n : null} state={state} latest={latest} change={change} documents={documents} templateName={templateName} companyName={companyName} userId={userId} busy={busy} />,
      nav: {
        onBack: busy ? undefined : back,
        reason: blockers.length > 0 ? "Fix this first: " + blockers[0] + (blockers.length > 1 ? " And " + (blockers.length - 1) + " more." : "") : null,
        info: busy ? "Checking everything once more…" : countNoun(count, "document") + ". Nothing is made before you " + (canSend ? "save or send." : "save."),
        ...(canSend
          ? { second: { ...save, disabled: save.disabled || blockers.length > 0 }, primary: { label: busy ? "Checking…" : "Next: signing", shortLabel: busy ? "Checking…" : "Next: signing", onClick: () => void toSigning(), disabled: busy || draft.saving } }
          : { primary: save }),
      },
    };
  })();

  // Told until the last blank of the documents read so far is filled in, in the bar, which is always in sight.
  const blankFirst = batch.error === FILL_IN_FIRST && firstNotReady({ ...state, companyIds: state.companyIds.filter(documents.isCurrent) }, documents.companies) !== null;
  const checkWho = "Check who signs. Each company gets one envelope with all its documents";
  // A phone has the line above Send up here, so that the bar at the foot is one low row.
  const signSubtitle = sign.summary.loading ? checkWho : (
    <>
      <span className="sign-sub-wide">{checkWho}</span>
      <span className="sign-sub-phone">{sign.summary.line}</span>
    </>
  );
  const error = batch.error === FILL_IN_FIRST && !blankFirst ? null : batch.error;
  return (
    <>
      {/* While drafts are being made, leaving or reloading would cut the batch short. */}
      <UnsavedChangesGuard dirty={busy || wouldLose || unmade} dialog={!slow} />
      <PageHead
        // From step 2 on the bar at the foot has its own Back: one Back only.
        back={state.step === 1 ? "/documents/generated" : undefined}
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title="Generate documents"
        subtitle={state.step === 1 ? "Choose the documents and who they are for" : state.step === 2 ? "Fill in the documents as they will be, and change any wording" : sign.rows ? "Each company has an envelope of its own" : signSubtitle}
      />
      {state.step === 1 && !batch.rows ? (
        <WizardDraftsCard
          drafts={savedDrafts}
          hasOlder={hasOlderDrafts}
          activeId={draftId}
          onDeleted={(id) => {
            if (id === draftId) setDraftId(null);
          }}
        />
      ) : null}
      <div className="steps-line">
        <Stepper steps={steps} current={state.step} onStep={(step) => (step === 3 ? void toSigning() : goTo(step as WizardState["step"]))} />
      </div>
      <section aria-label="Batch steps" ref={areaRef}>
        {main}
      </section>
      {error ? (
        <p role="alert" className={blankFirst ? "sr-only" : "form-error full"}>
          {error}
        </p>
      ) : null}
      <UnopenedDialog documents={sign.ask} onLook={lookFirst} onSend={() => void startSigning(true, true)} />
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
          {...(blankFirst && !busy ? { info: FILL_IN_FIRST, keepInfo: true } : {})}
          note={draft.note}
          noteFailed={draft.failed}
          discard={draftId ? <DiscardBatchDraftButton draftId={draftId} disabled={busy || draft.saving} onDiscarded={discarded} /> : null}
          saveExit={{
            onClick: saveAndExit,
            disabled: busy || draft.saving || state.templateIds.length === 0,
            title: state.templateIds.length === 0 ? "Add a template first, then save the draft." : undefined,
          }}
        />
      ) : null}
    </>
  );
}
