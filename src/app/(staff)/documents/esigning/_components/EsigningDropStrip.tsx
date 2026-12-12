"use client";

import { useRouter } from "next/navigation";
import { useState, type DragEvent } from "react";
import { Icon } from "@/components/ui";
import { exchangePendingUpload } from "../_lib/pending-upload";
import { sortPickedFiles } from "../_lib/sort-picked-files";

// The drop strip above the tabs: dropping or choosing PDFs opens the New envelope wizard, which adds them. With no usable PDF it
// stays here and says why, one line per file.
export function EsigningDropStrip({ newHref = "/documents/esigning/new" }: { newHref?: string }) {
  const router = useRouter();
  const [over, setOver] = useState(false);
  const [notices, setNotices] = useState<string[]>([]);
  function take(files: FileList | null | undefined) {
    const { pdfs, failures } = sortPickedFiles(files);
    if (pdfs.length === 0) {
      setNotices(failures.length > 0 ? failures : ["Only PDF files can be signed. Convert Word files to PDF first."]);
      return;
    }
    setNotices([]);
    // Every file goes, so the wizard can report the ones it cannot add. Copied now: the chooser's list empties when it is reset.
    exchangePendingUpload(Array.from(files ?? []));
    router.push(newHref);
  }
  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files);
  }
  return (
    <label
      className={"drop esg-drop-strip" + (over ? " over" : "")}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <Icon name="upload" size={20} />
      <span>
        <b>Drop PDFs here to start an envelope</b>
        <span role="alert">
          {notices.map((notice, index) => (
            <span key={index} className="form-error">
              {" " + notice}
            </span>
          ))}
        </span>
      </span>
      <input
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="esg-sr-only"
        onChange={(event) => {
          const files = event.currentTarget.files;
          take(files);
          event.currentTarget.value = "";
        }}
      />
    </label>
  );
}
