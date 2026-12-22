// Sends one save of the page. It is given the version to carry; versionOf reads the new version from its result, undefined when it was refused.
export type SendSave = <T>(send: (seenVersion: number) => Promise<T>, versionOf: (result: T) => number | undefined) => Promise<T>;

// Lets the saves of one page wait for each other, so each carries the version the one before it made and none is refused as somebody else's
// change. A save that is refused or fails moves nothing on and never holds up the next. onMove hears of each new version.
export function saveQueue(loaded: number, onMove: (version: number) => void): SendSave {
  let version = loaded;
  let last: Promise<unknown> = Promise.resolve();
  return (send, versionOf) => {
    const turn = last.then(async () => {
      const result = await send(version);
      const made = versionOf(result);
      if (made !== undefined) {
        version = made;
        onMove(made);
      }
      return result;
    });
    last = turn.catch(() => undefined);
    return turn;
  };
}
