import Link from "next/link";
import c from "./account.module.css";

export type Item = { key: string; date?: string; title: string; href?: string; sub?: React.ReactNode; state?: string; act?: boolean; action?: React.ReactNode; sample?: boolean };
/** A titled list. `empty` says what will appear and what to do next. */
export function Block({ title, items, empty, more }: { title: string; items: Item[]; empty: React.ReactNode; more?: { href: string; label: string } }) {
  return (
    <section className={c.block}>
      <h2>{title}</h2>
      {items.length ? (
        <ul className={c.list}>
          {items.map((i) => (
            <li key={i.key} className={i.date ? undefined : c.plain}>
              {i.date && <span className={c.date}>{i.date}</span>}
              <div>{i.href ? <Link href={i.href}>{i.title}</Link> : <strong>{i.title}</strong>}{i.sample && <span className="sample"> Sample</span>}{i.sub && <span className={c.sub}>{i.sub}</span>}</div>
              {i.action ?? (i.state && <span className={c.state} data-act={i.act}>{i.state}</span>)}
            </li>
          ))}
        </ul>
      ) : <p>{empty}</p>}
      {more && items.length > 0 && <Link className="text-link" href={more.href}>{more.label}</Link>}
    </section>
  );
}
