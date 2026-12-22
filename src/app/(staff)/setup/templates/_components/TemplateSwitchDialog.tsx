"use client";

import { useRouter } from "next/navigation";
import { useCallback, useContext, useEffect, useState, useTransition } from "react";
import { ConfirmDialog, useToast } from "@/components/ui";
import { SWITCH_LABELS } from "@/lib/templates/switch/switch-labels";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { TemplateVersionContext } from "../[id]/_components/template-version-context";
import { switchWords } from "../_lib/switch-words";
import { loadTemplateSwitchAction } from "../actions/load-template-switch-action";
import { switchTemplateAction } from "../actions/switch-template-action";
import { SwitchReport } from "./SwitchReport";
import { SwitchUsers } from "./SwitchUsers";

const OFFLINE = "Could not reach the server. Check your connection and try again.";

// The one dialog before a template is turned on or off: what moves or uses it, what the conversion from Word reported, and what stops it.
// It reads this when it opens, and again after a refusal, so what is confirmed is what is shown.
export function TemplateSwitchDialog({ templateId, onClose }: { templateId: string; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const { save } = useContext(TemplateVersionContext);
  const [plan, setPlan] = useState<TemplateSwitchPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = useCallback(async () => {
    const loaded = await loadTemplateSwitchAction(templateId).catch(() => ({ error: OFFLINE }));
    if ("plan" in loaded) setPlan(loaded.plan);
    else setError(loaded.error);
  }, [templateId]);
  useEffect(() => void load(), [load]);

  const confirm = (stamp: string, done: string) =>
    start(async () => {
      setError(null);
      let seen = 0;
      try {
        // It waits for the page's own saves. The page takes over the new version only when nobody else saved in between, or its next save
        // would write over theirs.
        const result = await save(
          (version) => {
            seen = version;
            return switchTemplateAction(templateId, stamp);
          },
          (made) => (made.ok && made.version === seen + 1 ? made.version : undefined),
        );
        if (result.ok) {
          toast(done);
          onClose();
          router.refresh();
          return;
        }
        setError(result.error);
        await load();
      } catch {
        setError(OFFLINE);
      }
    });

  const words = plan && switchWords(plan);
  const stopped = plan === null || plan.stops.length > 0;
  return (
    <ConfirmDialog
      open
      title={words?.title ?? "Turn on or off"}
      confirmLabel={plan ? SWITCH_LABELS[plan.kind] : ""}
      confirmHidden={stopped}
      cancelLabel={stopped ? "Close" : "Cancel"}
      pending={pending}
      error={error}
      onConfirm={() => plan && words && confirm(plan.stamp, words.done)}
      onCancel={onClose}
    >
      {plan && words ? (
        <>
          <p className="mut">{words.text}</p>
          {plan.stops.map((stop) => (
            <p key={stop} className="form-error">
              {stop}
            </p>
          ))}
          <SwitchUsers plan={plan} />
          {plan.report ? <SwitchReport report={plan.report} /> : null}
        </>
      ) : error ? null : (
        <p className="mut" role="status">
          Looking up what uses it
        </p>
      )}
    </ConfirmDialog>
  );
}
