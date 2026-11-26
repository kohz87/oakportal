// An https address, or plain http only for this machine (localhost and 127.0.0.1), for development.
export function isHttpsOrLoopback(value: string): boolean {
  try {
    const url = new URL(value);
    const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "https:" || (url.protocol === "http:" && loopback);
  } catch {
    return false;
  }
}
