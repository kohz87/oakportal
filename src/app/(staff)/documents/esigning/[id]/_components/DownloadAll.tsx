"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";

// "Download all" with the reason the last try gave no zip. A plain anchor, so a success only downloads and a failure loads the
// page again with its reason; trying again takes the old reason away, since a download that works leaves the page as it is.
export function DownloadAll({ href, failure }: { href: string; failure: string | null }) {
  const [tried, setTried] = useState(false);
  return (
    <span className="stack esg-download-all">
      <a className={buttonClasses({ variant: "primary", size: "sm" })} href={href} onClick={() => setTried(true)}>
        <Icon name="download" size={16} />
        Download all
      </a>
      {failure && !tried ? (
        <span role="alert" className="form-error">
          {failure}
        </span>
      ) : null}
    </span>
  );
}
