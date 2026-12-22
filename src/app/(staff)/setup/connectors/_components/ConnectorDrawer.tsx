"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { Drawer, DrawerHead } from "@/components/ui";
import type { ConnectorType } from "@/generated/prisma/client";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { CONNECTOR_TYPE_LABELS } from "@/server/connectors/provider-labels";
import { ConnectorForm } from "./ConnectorForm";

export interface ConnectorDrawerProps {
  connector: ConnectorDto | null;
  newType: ConnectorType;
  closeHref: string;
  redirectUri?: string | null;
}

// The configure drawer (or the Add connector drawer). Closing it returns to the list URL.
export function ConnectorDrawer({ connector, newType, closeHref, redirectUri }: ConnectorDrawerProps) {
  const router = useRouter();
  const close = useCallback(() => router.replace(closeHref), [router, closeHref]);
  const title = connector ? "Configure " + connector.name : "Add connector";
  return (
    <Drawer open onClose={close} label={title}>
      <DrawerHead title={title} />
      <div className="stack">
        <span className="s">
          {connector ? CONNECTOR_TYPE_LABELS[connector.type] : "Secrets are encrypted and never shown again."}
        </span>
      </div>
      <ConnectorForm
        key={connector?.id ?? "new-" + newType}
        connector={connector}
        initialType={newType}
        onDone={close}
        onCancel={close}
        redirectUri={redirectUri}
      />
    </Drawer>
  );
}
