const NEW_ID = /^c([0-9a-z]{8})[0-9a-z]{3}[0-9a-f]{16}$/;

// When an id was made (see newId), to the millisecond; null for text of any other shape. An id that came from a browser can be made up, so use
// the time for a hint only, never to allow or refuse anything.
export function timeOfId(id: string): Date | null {
  const clock = NEW_ID.exec(id)?.[1];
  return clock === undefined ? null : new Date(parseInt(clock, 36));
}
