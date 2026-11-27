"use client";

import Link from "next/link";
import { useState } from "react";
import { Dialog, MoreMenu } from "@/components/ui";
import { LogCommunicationForm, type LogCompanyOption } from "./LogCommunicationForm";

export interface LogCommunicationButtonProps {
  /** Left out when the person cannot read companies; Log a call or meeting is then not offered. */
  companies?: readonly LogCompanyOption[];
  /** True while the "Calls, meetings and notes" card is on the page. */
  logShown: boolean;
}

// The Matched emails card's More menu: Log a call or meeting (its dialog opens beside the menu) and a link that shows
// or hides the "Calls, meetings and notes" card, which the mockup does not have by default.
export function LogCommunicationButton({ companies, logShown }: LogCommunicationButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MoreMenu label="More actions for communication">
        {(closeMenu) => (
          <>
            {companies ? (
              <button type="button" onClick={() => { closeMenu(); setOpen(true); }}>Log a call or meeting</button>
            ) : null}
            <Link href={logShown ? "/communication" : "/communication?log=1"} onClick={closeMenu}>
              {logShown ? "Hide calls, meetings and notes" : "Show calls, meetings and notes"}
            </Link>
          </>
        )}
      </MoreMenu>
      <Dialog open={open} onClose={() => setOpen(false)} label="Log a call or meeting">
        <h2>Log a call or meeting</h2>
        <LogCommunicationForm companies={companies} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
