"use client";

import type { CSSProperties } from "react";
import { signFieldLabel } from "../_lib/sign-field-label";
import { PdfPageCanvas } from "@/app/(staff)/documents/esigning/new/_components/PdfPageCanvas";

export interface SignDocumentField {
  id: string;
  page: number;
  // Fractions of the page, 0 to 1, as stored for each field.
  x: number;
  y: number;
  width: number;
  height: number;
  type: string;
  label: string | null;
}

export interface SignDocumentView {
  id: string;
  name: string;
  pageCount: number;
  fileUrl: string;
  fields: SignDocumentField[];
}

export interface SignDocumentPagesProps {
  documents: SignDocumentView[];
}

// Read-only view of the signer's documents: every page drawn with the signer's own field boxes over it.
export function SignDocumentPages({ documents }: SignDocumentPagesProps) {
  return (
    <div className="sgn-docs">
      {documents.map((doc) => (
        <section key={doc.id} className="card" aria-label={doc.name}>
          <div className="sgn-doc-head">
            <b>{doc.name}</b>
            <a className="btn sgn-open" href={doc.fileUrl}>
              Open PDF
            </a>
          </div>
          {Array.from({ length: doc.pageCount }, (_, index) => index + 1).map((pageNumber) => (
            <div key={pageNumber} className="sgn-page">
              <PdfPageCanvas src={doc.fileUrl} pageNumber={pageNumber} />
              {doc.fields
                .filter((field) => field.page === pageNumber)
                .map((field) => (
                  <div
                    key={field.id}
                    className="sgn-box"
                    data-type={field.type}
                    title={signFieldLabel(field.type, field.label)}
                    style={
                      {
                        "--x": field.x * 100 + "%",
                        "--y": field.y * 100 + "%",
                        "--w": field.width * 100 + "%",
                        "--h": field.height * 100 + "%",
                      } as CSSProperties
                    }
                  >
                    <span className="sgn-box-label">{signFieldLabel(field.type, field.label)}</span>
                  </div>
                ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
