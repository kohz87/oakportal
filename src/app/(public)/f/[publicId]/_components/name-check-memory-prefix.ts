// The start of every sessionStorage key under which a form's checked names are remembered in this tab.
export function nameCheckMemoryPrefix(checkUrl: string): string {
  return "pubform-name:" + checkUrl + ":";
}
