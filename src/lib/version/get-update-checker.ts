import { createUpdateChecker, type UpdateChecker } from "./create-update-checker";
import { getBuildInfo } from "./get-build-info";
import { readUpdateSettings } from "./read-update-settings";

const KEY = Symbol.for("oakportal.updateChecker");

// The one checker of this process (kept on globalThis so a dev reload does not forget the last answer).
// The settings are read when it is first used; changing UPDATE_CHECK_* needs a restart.
export function getUpdateChecker(): UpdateChecker {
  const holder = globalThis as unknown as Record<symbol, UpdateChecker | undefined>;
  holder[KEY] ??= createUpdateChecker({
    settings: readUpdateSettings(),
    build: getBuildInfo(),
    fetcher: (url, init) => fetch(url, init),
  });
  return holder[KEY];
}
