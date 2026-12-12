"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { scheduleRefreshes } from "../_lib/schedule-refreshes";

// Delays between page refreshes. While the files are being made: about four minutes in all. For the email results that
// follow them: twenty seconds in all.
const REFRESH_DELAYS_MS = {
  files: [3000, 5000, 8000, 13000, 20000, 30000, 30000, 30000, 60000, 60000],
  mail: [2000, 3000, 5000, 10000],
};

// Refreshes the envelope page while something on it is still on its way, so the card moves on by itself. Renders nothing;
// only when the polling for files runs out does it say to reload. Unmounting ends the polling.
export function CompletionPoll({ waitingFor }: { waitingFor: "files" | "mail" }) {
  const router = useRouter();
  const [stopped, setStopped] = useState(false);
  useEffect(() => scheduleRefreshes(() => router.refresh(), REFRESH_DELAYS_MS[waitingFor], () => setStopped(true)), [router, waitingFor]);
  if (!stopped || waitingFor === "mail") return null;
  return <p className="foot-note">Still preparing. Reload the page to check again.</p>;
}
