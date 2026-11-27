"use client";

import { useRouter } from "next/navigation";
import { useState, type DragEvent } from "react";
import { Icon } from "@/components/ui";
import { droppedPdf } from "../_lib/dropped-pdf";
import { exchangePendingUpload } from "../_lib/pending-upload";
import { MAX_UPLOAD_BYTES } from "../new/actions/upload-limits";

// The drop strip above the tabs: dropping or choosing a PDF opens the New envelope wizard with that file already added.
export function EsigningDropStrip() {
  const router = useRouter();
  const [over, setOver] = useState(false);
  const [notice, setNotice] = useState("");
  function take(files: FileList | null | undefined) {
    const file = droppedPdf(files);
    if (!file) {
      setNotice("Only PDF files can be signed. Convert Word files to PDF first.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setNotice("That file is over 25 MB. Choose a smaller PDF.");
      return;
    }
    setNotice("");
    exchangePendingUpload(file);
    router.push("/documents/esigning/new");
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
        <b>Drop a PDF here to start an envelope</b>
        {notice ? <span className="form-error"> {notice}</span> : null}
      </span>
      <input
        type="file"
        accept=".pdf,application/pdf"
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
