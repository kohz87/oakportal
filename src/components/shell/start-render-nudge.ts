// Calls render on a short, steady beat while the page is visible, and returns the way to stop. A hidden page has no timer at all.
// See StuckUpdateNudge for why.
export function startRenderNudge(render: () => void, page: EventTarget & { hidden: boolean }): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  const pause = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const follow = () => {
    if (page.hidden) pause();
    else timer ??= setInterval(render, 500);
  };
  page.addEventListener("visibilitychange", follow);
  follow();
  return () => {
    page.removeEventListener("visibilitychange", follow);
    pause();
  };
}
