// Set by server.mjs from the socket address and an HMAC of it; a client cannot send a valid pair.
export const SOCKET_IP_HEADER = "x-oak-socket-ip";
export const SOCKET_SIG_HEADER = "x-oak-socket-sig";
