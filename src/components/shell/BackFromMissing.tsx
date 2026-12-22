"use client";

import { usePathname } from "next/navigation";
import { useContext, useEffect } from "react";
import { BackScopeContext } from "@/components/ui/back-scope-context";
import { BackLink } from "@/components/ui/BackLink";
import { forgetVisit } from "@/lib/surface/back-trail/forget-visit";

/** Back on a page or record that is not there (deleted, or merged away), which also takes it out of the Back trail. */
export function BackFromMissing() {
  const scope = useContext(BackScopeContext);
  const pathname = usePathname();
  useEffect(() => {
    if (scope) forgetVisit(scope, pathname);
  }, [scope, pathname]);
  return <BackLink fallback="/" />;
}
