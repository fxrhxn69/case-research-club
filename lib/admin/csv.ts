/**
 * One CSV cell. A spreadsheet runs text that starts with = + - or @ as a formula, and registrants type this
 * text themselves, so those cells get a leading apostrophe.
 */
export function csvCell(value: string | null) {
  const v = value ?? "";
  const safe = /^[\s\u0000]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r\n]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}
/** The byte order mark makes Excel read Bangla names correctly. */
export const toCsv = (lines: (string | null)[][]) => "\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n") + "\r\n";
