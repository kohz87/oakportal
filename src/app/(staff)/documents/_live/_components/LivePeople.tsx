import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { Party } from "@/lib/templates/party/party-types";
import { ToggleRow } from "../../esigning/new/_components/ToggleRow";
import { PartyContactSearch } from "../../generate/_components/PartyContactSearch";
import { livePeopleLists } from "../_lib/live-people-lists";

export interface LivePeopleProps {
  state: LiveState;
  /** Whom the company lists today for each list, by the list's name. */
  offered: Readonly<Record<string, readonly Party[]>>;
  /** The page has a card of its own for the resolutions. */
  ownResolutions?: boolean;
  /** The person being read from the records, during which the switches wait. */
  busy: string | null;
  onPerson: (list: string, key: string, name: string, on: boolean) => void;
  /** What a listed person is asked besides, under their switch. */
  asked?: (list: string, key: string) => ReactNode;
  /** What else stands under a list. */
  under?: (list: string) => ReactNode;
}

// Who the repeated sections of a document print for: a switch for each person. Switched off, their text is kept for later. A list of contacts
// takes anybody in the contacts too. A document that repeats for nobody has no card.
export function LivePeople({ state, offered, ownResolutions = false, busy, onPerson, asked, under }: LivePeopleProps) {
  return livePeopleLists(state, offered).filter(({ repeat }) => !(ownResolutions && repeat === "resolutions")).map(({ list, title, subtitle, rows, contacts }) => (
    <Card key={list} title={title} subtitle={subtitle}>
      <div className="live-switches live-people">
        {rows.length === 0 ? <p className="sub">Nobody yet.</p> : null}
        {rows.map(({ key, name, note, on }) => (
          <div key={key} className="live-switch">
            <ToggleRow label={name} detail={note || undefined} checked={on} disabled={busy !== null} onChange={(next) => onPerson(list, key, name, next)} />
            {on ? asked?.(list, key) : null}
          </div>
        ))}
        {contacts ? (
          <PartyContactSearch
            chosenKeys={rows.filter((row) => row.on).map((row) => row.key)}
            single={false}
            name={"live-" + list}
            label={"Add to " + title}
            onToggle={(party) => onPerson(list, party.key, party.name, !rows.some((row) => row.on && row.key === party.key))}
          />
        ) : null}
        {under?.(list)}
      </div>
    </Card>
  ));
}
