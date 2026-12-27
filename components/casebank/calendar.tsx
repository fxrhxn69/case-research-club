// Layout idea: a month grid with the month's list underneath, as in 21st.dev/@shadcnspace/components/calendar-08.
import Link from "next/link";
import s from "./ui.module.css";

const DHAKA = 6 * 36e5;
/** Year, month (0 to 11) and day in Dhaka. */
export const dhaka = (d: Date) => { const x = new Date(d.getTime() + DHAKA); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() }; };
export const monthKey = (y: number, m: number) => { const x = new Date(Date.UTC(y, m, 1)); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}`; };
export const monthName = (y: number, m: number) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m, 1)));
const weekdays = [["Sun", "Sunday"], ["Mon", "Monday"], ["Tue", "Tuesday"], ["Wed", "Wednesday"], ["Thu", "Thursday"], ["Fri", "Friday"], ["Sat", "Saturday"]];

export function Calendar({ year, month, items, link }: { year: number; month: number; items: { slug: string; name: string; deadline: Date }[]; link: (month: string) => string }) {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((first + days) / 7) * 7 }, (_, i) => (i >= first && i < first + days ? i - first + 1 : null));
  const now = dhaka(new Date());
  return (
    <>
      <div className={s.month}>
        <h2 id="month">{monthName(year, month)}</h2>
        <div>
          <Link scroll={false} className="text-link" href={link(monthKey(year, month - 1))}>Previous<span className={s.vh}> month</span></Link>
          <Link scroll={false} className="text-link" href={link(monthKey(year, month + 1))}>Next<span className={s.vh}> month</span></Link>
        </div>
      </div>
      <table className={s.calendar} aria-labelledby="month">
        <thead><tr>{weekdays.map(([short, long]) => <th key={short} scope="col" abbr={long}>{short}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
            <tr key={w}>
              {cells.slice(w * 7, w * 7 + 7).map((d, i) => d === null ? <td key={i} className={s.out} /> : (
                <td key={i}>
                  <span className={`${s.day} ${now.y === year && now.m === month && now.d === d ? s.today : ""}`}>{d}</span>
                  {items.filter((c) => dhaka(c.deadline).d === d).map((c) => <Link key={c.slug} className={s.entry} href={`/competitions/${c.slug}`}><span>{c.name}</span></Link>)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
