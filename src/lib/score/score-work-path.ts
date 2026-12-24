// The path that answers for one job of a trigger: "/hooks/<triggerId>/work/<id>". Null when the trigger address is not of the form
// <origin>/hooks/<triggerId>, or the id Score gave has characters that could make it another path.
export function scoreWorkPath(triggerUrl: string, workId: string): string | null {
  if (!URL.canParse(triggerUrl)) return null;
  const triggerId = /^\/hooks\/([A-Za-z0-9._~-]+)\/?$/.exec(new URL(triggerUrl).pathname)?.[1];
  if (!triggerId || !/^[A-Za-z0-9._~-]{1,200}$/.test(workId) || /^\.+$/.test(workId)) return null;
  return "/hooks/" + triggerId + "/work/" + workId;
}
