"use client";

// One page of a document with its fields, fitted whole inside a box of fixed shape. Read only: the review step does not edit.
import { useState, type CSSProperties } from "react";
import { fitPageWidth } from "../_lib/fit-page-width";
import type { WizardField, WizardSigner } from "../_lib/wizard-types";
import { FieldCanvas } from "./FieldCanvas";

// The preview box is three units wide for every four high, portrait or not.
const BOX_RATIO = 3 / 4;

export interface PreviewPageProps {
  src: string;
  page: number;
  fields: WizardField[];
  signers: WizardSigner[];
}

export function PreviewPage({ src, page, fields, signers }: PreviewPageProps) {
  const [width, setWidth] = useState(100);
  return (
    <div className="esg-prev-box">
      <div className="esg-prev-page" style={{ "--fit": width + "%" } as CSSProperties}>
        <FieldCanvas
          src={src}
          pageNumber={page}
          fields={fields.filter((field) => field.page === page)}
          signers={signers}
          selectedKey={null}
          tool={null}
          readOnly
          onPageSize={(size: { width: number; height: number }) => setWidth(fitPageWidth(size.width, size.height, BOX_RATIO))}
          onPlace={() => undefined}
          onSelect={() => undefined}
          onRect={() => undefined}
          onCommit={() => undefined}
        />
      </div>
    </div>
  );
}
