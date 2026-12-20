"use client";

import { useState } from "react";
import { Card, TogglePill } from "@/components/ui";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { useSettingsSave } from "./use-settings-save";

export interface LookSettingsCardProps {
  formId: string;
  hideLogo: SettingsTabProps["hideLogo"];
  hideFooter: SettingsTabProps["hideFooter"];
}

// "Logo and footer": each switch saves at once. The switches read "show", the stored keys say "hide".
export function LookSettingsCard({ formId, hideLogo, hideFooter }: LookSettingsCardProps) {
  const { save, error } = useSettingsSave(formId, "look");
  const [logo, setLogo] = useState(!hideLogo);
  const [footer, setFooter] = useState(!hideFooter);
  return (
    <Card title="Logo and footer" subtitle="What shows at the top and bottom of the form">
      <div className="stack">
        <TogglePill
          label="Show logo"
          checked={logo}
          onChange={(next) => {
            setLogo(next);
            save({ hideLogo: !next }, () => setLogo(!next));
          }}
        />
        <TogglePill
          label="Show footer"
          checked={footer}
          onChange={(next) => {
            setFooter(next);
            save({ hideFooter: !next }, () => setFooter(!next));
          }}
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
