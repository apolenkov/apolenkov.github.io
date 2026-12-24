// The published deck is a StatiCrypt login page around a ciphertext. Its digest covers the whole
// page except the two values that a new build changes, so plain text added anywhere beside them
// (markup, comment, style or script) changes the digest.
import { createHash } from "node:crypto";

const CIPHERTEXT = /("staticryptEncryptedMsgUniqueVariableName":")[0-9a-f]+"/;
const SALT = /("staticryptSaltUniqueVariableName":")[0-9a-f]+"/;

/** SHA-256 of the page with its ciphertext and salt left empty; a second copy of either stays in. */
export const shellDigest = (page: string): string =>
  createHash("sha256").update(page.replace(CIPHERTEXT, '$1"').replace(SALT, '$1"')).digest("hex");
