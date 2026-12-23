import { Button, Card, Field, SelectInput, TextArea } from "@/components/ui";
import { REMIND_EVERY_DAYS } from "@/server/esigning/reminder-day-choices";
import { scheduleDayOptions } from "../../esigning/[id]/_lib/schedule-day-options";
import { ToggleRow } from "../../esigning/new/_components/ToggleRow";
import type { SigningChoices } from "../_lib/wizard-types";

export interface SignMessageCardProps {
  choices: SigningChoices;
  onChoices: (choices: SigningChoices) => void;
  /** With one company: its envelope opens in e-signing. */
  onOpenInEsigning: () => void;
  /** With several: whether the one on the screen waits there while the others are sent, and the way to change it. Null with one. */
  held: boolean | null;
  onHold: (held: boolean) => void;
  loading: boolean;
}

const FIRST_EVERY_DAYS = 3;

// The message and the settings for every envelope of the batch. For more than these there is e-signing itself.
export function SignMessageCard({ choices, onChoices, onOpenInEsigning, held, onHold, loading }: SignMessageCardProps) {
  const put = (patch: Partial<SigningChoices>) => onChoices({ ...choices, ...patch });
  return (
    <Card title="Message" subtitle="Goes by email with the signing link.">
      <TextArea aria-label="Message to the signers" rows={4} maxLength={2000} value={choices.message} onChange={(event) => put({ message: event.target.value })} />
      <ToggleRow checked={choices.inTurn} label="Signers go one after another" detail="In the order shown. Each gets the link when the one before has signed." onChange={(inTurn) => put({ inTurn })} />
      <ToggleRow checked={choices.remindEvery !== null} label="Send reminders" detail="Stops when they sign or decline." onChange={(on) => put({ remindEvery: on ? FIRST_EVERY_DAYS : null })} />
      {choices.remindEvery !== null ? (
        <Field label="Remind every">
          <SelectInput value={String(choices.remindEvery)} options={scheduleDayOptions(REMIND_EVERY_DAYS, choices.remindEvery).slice(1)} onChange={(event) => put({ remindEvery: Number(event.target.value) })} />
        </Field>
      ) : null}
      <div className="sign-more">
        <span className="foot-note" role="status">{held ? "This company’s envelope waits for you in e-signing. It does not hold back the others." : "For an access code, an expiry date, copies to others or another place to sign:"}</span>
        <Button size="sm" disabled={loading} onClick={() => (held === null ? onOpenInEsigning() : onHold(!held))}>
          {held === null ? "Open in e-signing" : held ? "Send it from here" : "Finish this one in e-signing"}
        </Button>
      </div>
    </Card>
  );
}
