"use client";

import { useEffect, useRef } from "react";

// Tells the wizard while something is typed in a form but not added yet, and takes it back when the form goes away.
export function useReportPending(pending: boolean, report: (pending: boolean) => void): void {
  const latest = useRef(report);
  useEffect(() => {
    latest.current = report;
  });
  useEffect(() => {
    latest.current(pending);
  }, [pending]);
  useEffect(() => () => latest.current(false), []);
}
