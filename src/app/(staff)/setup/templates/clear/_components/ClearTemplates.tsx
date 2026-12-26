"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { binMoveStops } from "@/lib/templates/clear/bin-move-stops";
import { clearResult } from "@/lib/templates/clear/clear-result";
import type { ClearFacts } from "@/lib/templates/clear/clear-types";
import { useMovedToast } from "../../../bin/_lib/use-moved-toast";
import { clearTemplatesAction } from "../actions/clear-templates-action";
import { ClearSummary } from "./ClearSummary";
import { KeepList } from "./KeepList";

// The clearing: the list of what stays on the left, and what that means on the right. What goes is worked out here with the function the server uses, and the server is sent exactly that.
export function ClearTemplates({ facts }: { facts: ClearFacts }) {
  const router = useRouter();
  const moved = useMovedToast();
  const [templateIds, setTemplateIds] = useState(() => facts.templates.filter((one) => one.suggested !== null).map((one) => one.id));
  const [sectionIds, setSectionIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const result = useMemo(() => clearResult(facts, { templateIds, sectionIds }), [facts, templateIds, sectionIds]);
  const go = { templateIds: result.templates.go.map((one) => one.id), sectionIds: result.sections.go.map((one) => one.id) };
  const toggled = (list: string[], id: string) => (list.includes(id) ? list.filter((one) => one !== id) : [...list, id]);
  const clear = (word: string) =>
    start(async () => {
      setError(null);
      try {
        const done = await clearTemplatesAction(go, word);
        if (!done.ok) {
          setError(done.error);
          router.refresh();
          return;
        }
        moved(done);
        router.push("/setup/templates");
      } catch (err) {
        unstable_rethrow(err);
        setError("Couldn't reach the server. Check your connection and try again.");
      }
    });
  return (
    <div className="pick-step">
      <KeepList facts={facts} result={result} ticked={{ templateIds, sectionIds }} onTemplate={(id) => setTemplateIds((list) => toggled(list, id))} onSection={(id) => setSectionIds((list) => toggled(list, id))} />
      <ClearSummary result={result} stops={binMoveStops(facts, go)} pending={pending} error={error} onClear={clear} />
    </div>
  );
}
