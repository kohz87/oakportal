"use client";

import { useState, type CSSProperties } from "react";
import { signFieldLabel } from "../_lib/sign-field-label";
import { FieldPreviewText } from "./FieldPreviewText";
import { useTypedAnswers } from "./use-typed-answers";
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
  // The saved answer, or today's date for the date signed; what the signer types replaces it on screen.
  value: string;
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

const TYPED = new Set(["NAME", "COMPANY", "TITLE", "TEXT"]);

// Read-only view of the signer's documents: every page drawn with the signer's own field boxes over it. Text answers show
// inside their boxes as they are typed, laid out the way the signed PDF will be.
export function SignDocumentPages({ documents }: SignDocumentPagesProps) {
  const values = useTypedAnswers(Object.fromEntries(documents.flatMap((d) => d.fields.map((f) => [f.id, f.value]))));
  // Each page's size in PDF points, known once it has been drawn.
  const [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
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
          {Array.from({ length: doc.pageCount }, (_, index) => index + 1).map((pageNumber) => {
            const key = doc.id + ":" + pageNumber;
            const size = sizes[key];
            return (
              <div key={pageNumber} className="sgn-page">
                <PdfPageCanvas src={doc.fileUrl} pageNumber={pageNumber} onPageSize={(next) => setSizes((all) => ({ ...all, [key]: next }))} />
                {doc.fields
                  .filter((field) => field.page === pageNumber)
                  .map((field) => {
                    const name = signFieldLabel(field.type, field.label);
                    const answered = TYPED.has(field.type) || field.type === "DATE_SIGNED";
                    const value = answered ? (values[field.id] ?? "") : "";
                    return (
                      <div
                        key={field.id}
                        id={"box-" + field.id}
                        tabIndex={-1}
                        className="sgn-box"
                        data-type={field.type}
                        title={name}
                        style={
                          {
                            "--x": field.x * 100 + "%",
                            "--y": field.y * 100 + "%",
                            "--w": field.width * 100 + "%",
                            "--h": field.height * 100 + "%",
                          } as CSSProperties
                        }
                      >
                        {value.trim() && size ? (
                          <FieldPreviewText value={value} width={field.width * size.width} height={field.height * size.height} />
                        ) : (
                          <span className="sgn-box-label">{name}</span>
                        )}
                        {TYPED.has(field.type) || field.type === "CHECKBOX" ? (
                          <a className={field.x > 0.5 ? "sgn-back end" : "sgn-back"} href={"#answer-" + field.id} aria-label={"Back to answer for " + name}>
                            Back to answer
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
