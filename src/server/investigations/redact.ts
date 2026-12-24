const MAX_STORED_LENGTH = 500;
const REDACTED = "[redacted]";

const KNOWN_TOKENS =
  /\b(?:sk|pk|rk)_(?:live|test)_\w{8,}|\bsk-[\w-]{16,}|\bgh[pousr]_\w{16,}|\bgithub_pat_\w{16,}|\bnpm_\w{16,}|\bnpg_\w{6,}|\bxox[abeoprs]-[\w-]{8,}|\bA(?:KIA|SIA)[A-Z0-9]{12,}|\bAIza[\w-]{20,}|\beyJ[\w-]{10,}\.[\w-]{10,}(?:\.[\w-]*)?/g;
const PRIVATE_KEY = /-----BEGIN [A-Z ]{0,30}PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]{0,30}PRIVATE KEY-----|$)/g;
const URL_PASSWORD = /(\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s:/@]{0,100}:)[^\s/@]{1,200}(?=@)/gi;
/** `API_SECRET=value` or `password: "value"`. Code such as `secret: process.env.X` is left alone. */
const ASSIGNED =
  /(\b[\w-]{0,40}(?:secret|password|passwd|token|api_?key|private_?key)\w{0,20}["'`]?\s{0,3}[:=]\s{0,3}["'`]?)(?!process\.|import\.|env\.)([^\s"'`,;(){}<>$]{12,200})(?![\w.]*\()/gi;

/** Masks likely secrets. The number of lines stays the same, so line numbers in masked text are still right. */
export const redact = (text: string): string =>
  text
    .replace(PRIVATE_KEY, (key) => key.replace(/[^\n]+/g, REDACTED))
    .replace(KNOWN_TOKENS, REDACTED)
    .replace(URL_PASSWORD, `$1${REDACTED}`)
    .replace(ASSIGNED, `$1${REDACTED}`);

/** Makes text from a repository safe to store: likely secrets are masked and very long text is cut. */
export function sanitize(text: string): string {
  // Cut generously first, so patterns never run over a megabyte-long line.
  const redacted = redact(text.slice(0, MAX_STORED_LENGTH * 4));
  return redacted.length > MAX_STORED_LENGTH ? `${redacted.slice(0, MAX_STORED_LENGTH)}…` : redacted;
}
