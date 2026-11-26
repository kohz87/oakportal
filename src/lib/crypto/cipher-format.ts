// Layout of encrypted values: "v1:<iv b64>:<tag b64>:<data b64>".
export const CIPHER_VERSION = "v1";
export const CIPHER_ALGORITHM = "aes-256-gcm";
export const IV_BYTES = 12;
export const TAG_BYTES = 16;
