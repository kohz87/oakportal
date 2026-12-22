"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { FloatingBar } from "@/components/ui/FloatingBar";
import type { RestoreState } from "./history-types";

export interface RestoreBarProps {
  /** Restores and sends the person on; returns only when it was refused. Posted: id, version and seenVersion. */
  action: (previous: RestoreState, formData: FormData) => Promise<RestoreState>;
  id: string;
  version: number;
  /** The current version this page shows. The restore is refused when someone has saved since. */
  seenVersion: number;
  /** What a restore would do, e.g. "Version 2 would come back as version 4.", or why there is none. */
  hint: string;
  /** False when this version cannot be restored; the hint says why. */
  allowed: boolean;
}

const INITIAL: RestoreState = {};

// The bar at the foot of a history page: what restoring the chosen version does, and the button. It asks for no confirmation, because
// a restore is itself a version that can be undone.
export function RestoreBar({ action, id, version, seenVersion, hint, allowed }: RestoreBarProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL);
  return (
    <form action={formAction} className="hist-restore">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="seenVersion" value={seenVersion} />
      {state.error ? (
        <p role="alert" className="notice">
          {state.error}
        </p>
      ) : null}
      <FloatingBar
        label="Restore a version"
        hint={hint}
        end={
          <Button type="submit" variant="primary" disabled={!allowed || pending}>
            {pending ? "Restoring…" : "Restore version " + version}
          </Button>
        }
      />
    </form>
  );
}
