import { ShowMissingPlace } from "./ShowMissingPlace";

// What keeps a draft from being finalised whatever is filled in, each in words, with the way to the place in its text or to the answer. A Word file opens in an editor of its own, which has no such place.
export function DraftStops({ stops, isWord = false }: { stops: readonly string[]; isWord?: boolean }) {
  return stops.map((stop) => {
    const inAnswer = stop.endsWith("Change it in the answer.");
    return (
      <p key={stop} className="form-error full" role="alert">
        {stop}
        {!isWord && (inAnswer || stop.includes("its text says “")) ? (
          <>
            {" "}
            <ShowMissingPlace inAnswer={inAnswer} />
          </>
        ) : null}
      </p>
    );
  });
}
