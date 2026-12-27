// Pure rules shared by the event pages, the registration form and the registration action.
export const eventTypes = { competition: "Competition", workshop: "Workshop", talk: "Talk", social: "Social" } as const;

type Timing = { startsAt: Date; endsAt: Date | null };
/** Over once it ends. Without an end time, an event lasts until midnight in Dhaka (UTC+6). */
export function isPast({ startsAt, endsAt }: Timing, now = Date.now()) {
  const day = 864e5, offset = 6 * 36e5;
  const end = endsAt?.getTime() ?? (Math.floor((startsAt.getTime() + offset) / day) + 1) * day - offset;
  return end <= now;
}

type Rules = Timing & { registrationClosesAt: Date | null; capacity: number | null; teamMin: number };
export type Registration = { state: "none" | "open" | "closed" | "full"; left: number | null };
/** Capacity counts people, so a team of three takes three places. */
export function registrationState(e: Rules, taken: number, now = Date.now()): Registration {
  const left = e.capacity === null ? null : Math.max(0, e.capacity - taken);
  if (!e.registrationClosesAt) return { state: "none", left };
  if (e.registrationClosesAt.getTime() <= now || isPast(e, now)) return { state: "closed", left };
  if (left !== null && left < e.teamMin) return { state: "full", left };
  return { state: "open", left };
}

export function teamRule(min: number, max: number) {
  if (max <= 1) return "Individual entry";
  if (min === max) return `Teams of ${max}`;
  return min <= 1 ? `Alone or in a team of up to ${max}` : `Teams of ${min} to ${max}`;
}
