"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { chooseBackHref } from "@/lib/surface/back-trail/choose-back-href";
import { readTrail } from "@/lib/surface/back-trail/read-trail";
import { BackScopeContext } from "./back-scope-context";
import { Icon } from "./Icon";

// The Back button above a sub-page's title: goes to the page it was opened from, as it was left, or to its parent page.
// The server draws the parent page; the remembered address follows once the page has mounted. BackTrail notes its click.
export function BackLink({ fallback }: { fallback: string }) {
  const scope = useContext(BackScopeContext);
  const [remembered, setRemembered] = useState<string | null>(null);
  const href = remembered ?? fallback;

  // After every render: the trail and the address can change under a button that stays mounted. Setting the same
  // address again does not render again, so this cannot loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const trail = scope ? readTrail(scope) : [];
    setRemembered(chooseBackHref({ search: window.location.search, trail, path: window.location.pathname, fallback }));
  });

  return (
    <Link href={href} className="btn sm back-link">
      <Icon name="back" /> Back
    </Link>
  );
}
