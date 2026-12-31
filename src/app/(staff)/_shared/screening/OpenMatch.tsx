import { ButtonLink, ListRow } from "@/components/ui";
import type { SentrowebMatch } from "@/lib/screening/sentroweb-match";
import { DecideScreeningButton, type DecideScreeningButtonProps } from "./DecideScreeningButton";
import { matchAbout } from "./match-about";

export interface OpenMatchProps extends DecideScreeningButtonProps {
  matches: readonly SentrowebMatch[];
  matchCount: number;
  /** The address of Sentroweb, when it is set up. */
  address: string | null;
  canDecide: boolean;
}

// Under a possible match nobody has decided on: what Sentroweb found, and for an Admin the way there and Decide.
export function OpenMatch({ of, matches, matchCount, address, canDecide }: OpenMatchProps) {
  return (
    <>
      {matches.map((one, at) => (
        <ListRow key={at} title={one.name} subtitle={matchAbout(one)} />
      ))}
      <div className="li screening-row">
        <span className="a">
          <span>
            {matchCount > matches.length && matches.length > 0 ? "The first " + matches.length + " of " + matchCount + " are shown. " : ""}
            {canDecide ? "Look at " + (matchCount === 1 ? "the match" : "the matches") + " in Sentroweb with your own sign-in, then say here what you found." : "An Admin looks at it in Sentroweb and decides."}
          </span>
        </span>
        {canDecide ? (
          <span className="acts">
            {address ? (
              <ButtonLink size="sm" href={address} target="_blank" rel="noopener noreferrer">
                Open Sentroweb
              </ButtonLink>
            ) : null}
            <DecideScreeningButton of={of} />
          </span>
        ) : null}
      </div>
    </>
  );
}
