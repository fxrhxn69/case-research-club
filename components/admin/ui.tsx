import Form from "next/form";
import Link from "next/link";
import c from "./admin.module.css";

export function PageHead({ title, text, back, children, done }: {
  title: string; text?: string; back?: { href: string; label: string }; children?: React.ReactNode; done?: string;
}) {
  const message = { added: "Added.", deleted: "Deleted." }[done ?? ""];
  return (
    <>
      <div className={c.head}>
        <div>
          {back && <Link href={back.href} className={c.back}>Back to {back.label}</Link>}
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
        {children && <div className={c.row}>{children}</div>}
      </div>
      {message && <p className="notice" role="status">{message}</p>}
    </>
  );
}

/** Explicit roles keep the table readable to screen readers when phones show each row as a block. */
export function Table({ caption, head, rows, empty }: { caption: string; head: string[]; rows: { key: string; cells: React.ReactNode[] }[]; empty: string }) {
  if (!rows.length) return <p className={c.empty}>{empty}</p>;
  return (
    <table className={c.table} role="table" aria-label={caption}>
      <thead role="rowgroup"><tr role="row">{head.map((h) => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr></thead>
      <tbody role="rowgroup">
        {rows.map((r) => (
          <tr key={r.key} role="row">{r.cells.map((cell, i) => <td key={head[i]} role="cell" data-label={head[i]}><div>{cell}</div></td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

const tones: Record<string, "wait" | "done"> = {
  pending: "wait", submitted: "wait", new: "wait", received: "wait",
  approved: "done", published: "done", confirmed: "done", cleared: "done", closed: "done",
};
const words: Record<string, string> = { submitted: "Waiting for review", pending: "Waiting", changes: "Changes requested", unclear: "Permission unclear", denied: "Permission denied" };
export const Status = ({ value }: { value: string }) => (
  <span className={c.status} data-tone={tones[value]}>{words[value] ?? value[0].toUpperCase() + value.slice(1)}</span>
);
export const SampleTag = ({ show }: { show: boolean }) => (show ? <span className="sample"> Sample</span> : null);

// Filter tabs with counts beside a search box. Structure after "Orders Table" by infiniterraetincelle on 21st.dev.
export function Tabs({ label, items, children }: { label: string; items: { href: string; label: string; count?: number; current: boolean }[]; children?: React.ReactNode }) {
  return (
    <div className={c.bar}>
      <nav className={c.tabs} aria-label={label}>
        {items.map((t) => <Link key={t.href} href={t.href} aria-current={t.current ? "page" : undefined}>{t.label}{t.count !== undefined && <span>{t.count}</span>}</Link>)}
      </nav>
      {children}
    </div>
  );
}
export function Search({ action, label, value, keep = {} }: { action: string; label: string; value: string; keep?: Record<string, string> }) {
  return (
    <Form action={action} className={c.search} role="search">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <input className={c.input} type="search" name="q" defaultValue={value} key={value} aria-label={label} placeholder={label} maxLength={100} />
      <button className={c.small}>Search</button>
    </Form>
  );
}
export function Pager({ page, total, size, href }: { page: number; total: number; size: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages === 1) return null;
  return (
    <nav className={c.row} aria-label="Pages">
      {page > 1 && <Link className={c.small} href={href(page - 1)}>Previous</Link>}
      <span className={c.quiet}>Page {page} of {pages}</span>
      {page < pages && <Link className={c.small} href={href(page + 1)}>Next</Link>}
    </nav>
  );
}
export { c as admin };
