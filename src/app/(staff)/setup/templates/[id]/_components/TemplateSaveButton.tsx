"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";

// Page-head Save for the template form. It stays disabled until the page has hydrated, as useKeptForm requires.
export function TemplateSaveButton() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <Button type="submit" form="template-form" variant="primary" disabled={!ready}>
      Save
    </Button>
  );
}
