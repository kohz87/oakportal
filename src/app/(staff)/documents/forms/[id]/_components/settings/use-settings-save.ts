import { useState } from "react";
import { useToast } from "@/components/ui";
import { actionFailureText } from "@/app/(staff)/_shared/action-failure-text";
import { saveFormSettingsAction } from "../../actions/save-form-settings-action";

// Saves a settings card's patch; onFail runs when the save did not go through, so a switch can go back to what is stored; onSaved runs when it did. "section" names the card, so a newer "Saved" toast replaces an older one from the same card.
export function useSettingsSave(formId: string, section: string): { save: (patch: Record<string, unknown>, onFail?: () => void, onSaved?: () => void) => void; pending: boolean; error: string | null } {
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = (patch: Record<string, unknown>, onFail?: () => void, onSaved?: () => void) => {
    const run = async () => {
      setPending(true);
      setError(null);
      try {
        const result = await saveFormSettingsAction({ formId, patch });
        if (result?.ok) {
          toast("Saved", { key: section });
          onSaved?.();
          return;
        }
        setError(actionFailureText(result) ?? "Could not save. Try again.");
        onFail?.();
      } catch {
        setError("Could not save. Check your connection and try again.");
        onFail?.();
      } finally {
        setPending(false);
      }
    };
    void run();
  };
  return { save, pending, error };
}
