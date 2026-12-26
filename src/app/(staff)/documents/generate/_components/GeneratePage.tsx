"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { leavingSave } from "../_lib/leaving-save";
import { OpenedGeneratePage, type OpenedGeneratePageProps } from "./OpenedGeneratePage";

// The readings of the page this browser tab has shown.
const shown = new Set<string>();

// The router keeps a page that was left as it was read, and shows it again after Back and Forward: without what was saved since. So one that was shown before, or was read while the last words of the page
// before it were still being saved, is read again first, and its wizard starts from that.
export function GeneratePage(props: OpenedGeneratePageProps) {
  const { asked, draft } = props;
  const router = useRouter();
  const [old] = useState(() => (shown.has(asked) || (draft !== null && leavingSave.running !== null) ? asked : null));
  const isOld = old === asked;
  useEffect(() => void shown.add(asked), [asked]);
  useEffect(() => {
    if (!isOld) return;
    let isHere = true;
    void Promise.resolve(leavingSave.running).then(() => (isHere ? router.refresh() : undefined));
    return () => {
      isHere = false;
    };
  }, [isOld, router]);
  if (!isOld) return <OpenedGeneratePage {...props} />;
  return (
    <section className="card" role="status" aria-live="polite">
      <p className="foot-note">Loading the draft…</p>
    </section>
  );
}
