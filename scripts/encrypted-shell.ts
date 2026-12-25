// The published deck is a StatiCrypt login page around a ciphertext. Its digest covers the whole
// page except the two values that a new build changes, so plain text added anywhere beside them
// (markup, comment, style or script) changes the digest.
import { createHash } from "node:crypto";

const CIPHERTEXT = /("staticryptEncryptedMsgUniqueVariableName":")[0-9a-f]+"/;
const SALT = /("staticryptSaltUniqueVariableName":")[0-9a-f]+"/;

/** SHA-256 of the page with its ciphertext and salt left empty; a second copy of either stays in. */
export const shellDigest = (page: string): string =>
  createHash("sha256").update(page.replace(CIPHERTEXT, '$1"').replace(SALT, '$1"')).digest("hex");

// StatiCrypt encodes a 32-byte HMAC, 16-byte IV and AES-CBC blocks, all in lowercase hex.
// This is a structural check only: authenticating or decrypting needs the private password.
const BLOCK_HEX_LENGTH = 32;
const SALT_HEX_LENGTH = 32;
const MIN_CIPHERTEXT_LENGTH = 1000;
const CIPHER_FIELD = /"staticryptEncryptedMsgUniqueVariableName":"([^"]*)"/g;
const SALT_FIELD = /"staticryptSaltUniqueVariableName":"([^"]*)"/g;

const singleHex = (page: string, field: RegExp): string | undefined => {
  const values = [...page.matchAll(field)];
  const value = values[0]?.[1] ?? "";
  return values.length === 1 && /^[0-9a-f]+$/.test(value) ? value : undefined;
};

const validCiphertext = (page: string): boolean => {
  const value = singleHex(page, CIPHER_FIELD);
  return (
    value !== undefined &&
    value.length >= MIN_CIPHERTEXT_LENGTH &&
    value.length % BLOCK_HEX_LENGTH === 0
  );
};

export const payloadProblems = (page: string): string[] => [
  ...(validCiphertext(page) ? [] : ["missing or malformed block-aligned StatiCrypt ciphertext"]),
  ...(singleHex(page, SALT_FIELD)?.length === SALT_HEX_LENGTH
    ? []
    : ["missing or malformed StatiCrypt salt"]),
];
