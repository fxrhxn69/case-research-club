/** Dhaka is UTC+6 all year. `datetime-local` values are always Dhaka wall time, whatever the server's zone. */
const OFFSET = 6 * 36e5;
export const toDhakaInput = (d: Date | null | undefined) => (d ? new Date(d.getTime() + OFFSET).toISOString().slice(0, 16) : "");
/** Null when the text is not a real date and time. */
export function fromDhakaInput(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) return null;
  const d = new Date(`${s.slice(0, 16)}:00+06:00`);
  return Number.isNaN(d.getTime()) || toDhakaInput(d) !== s.slice(0, 16) ? null : d;
}
/** Midnight on the first of the current month, in Dhaka. */
export const startOfDhakaMonth = (now = new Date()) => fromDhakaInput(`${toDhakaInput(now).slice(0, 7)}-01T00:00`)!;
