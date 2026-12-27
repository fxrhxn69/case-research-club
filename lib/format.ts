// Dates are always shown in Dhaka time, whatever the server's own zone.
const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...o });
export const formatDate = (d: Date) => f({ day: "numeric", month: "long", year: "numeric" }).format(d);
export const formatShortDate = (d: Date) => f({ day: "numeric", month: "short" }).format(d);
export const formatDateTime = (d: Date) => f({ day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
/** Only http(s) links may be rendered from user input. */
export const safeUrl = (s: string | null | undefined) => (s && /^https?:\/\//i.test(s) ? s : null);
export const paragraphs = (s: string) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
