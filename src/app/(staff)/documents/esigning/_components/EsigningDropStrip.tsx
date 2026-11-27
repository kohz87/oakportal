"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";

// The drop strip above the tabs: choosing or dropping a file opens the New envelope wizard.
export function EsigningDropStrip() {
  const router = useRouter();
  return (
    <label className="drop esg-drop-strip">
      <Icon name="upload" size={20} />
      <span>
        <b>Drop PDF or Word files here to start an envelope</b>
      </span>
      <input
        type="file"
        accept=".pdf,.doc,.docx"
        className="esg-sr-only"
        onChange={(event) => {
          event.currentTarget.value = "";
          router.push("/documents/esigning/new");
        }}
      />
    </label>
  );
}
