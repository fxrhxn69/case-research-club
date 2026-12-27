"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import s from "./ui.module.css";

export type FilterField = { name: string; label: string; any: string; options: { value: string; label: string }[] };
/** Filters kept in the URL, so results can be shared and the back button works. Without JavaScript it is a normal form. */
export function Filters({ search, fields, count, noun }: { search: string; fields: FilterField[]; count: number; noun: [string, string] }) {
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const names = ["q", ...fields.map((f) => f.name)];
  const read = () => Object.fromEntries(names.map((n) => [n, params.get(n) ?? ""]));
  const [v, setV] = useState<Record<string, string>>(read);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const box = useRef<HTMLInputElement>(null);
  const key = params.toString();
  useEffect(() => {
    // Follow the back button, but never overwrite what is being typed.
    setV((old) => (document.activeElement === box.current ? { ...read(), q: old.q } : read()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (next: Record<string, string>, wait = 0) => {
    setV(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const p = new URLSearchParams(params);
      for (const n of names) next[n]?.trim() ? p.set(n, next[n].trim()) : p.delete(n);
      start(() => router.replace(p.size ? `${path}?${p}` : path, { scroll: false }));
    }, wait);
  };
  const active = names.some((n) => v[n]);
  return (
    <form role="search" aria-label={search} onSubmit={(e) => { e.preventDefault(); go(v); }}>
      <div className={s.filters}>
        <div className={`field ${s.search}`}>
          <label htmlFor="q">{search}</label>
          <input ref={box} id="q" name="q" type="search" maxLength={200} value={v.q} onChange={(e) => go({ ...v, q: e.target.value }, 300)} />
        </div>
        {fields.map((f) => (
          <div className="field" key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>
            <select id={f.name} name={f.name} value={v[f.name]} onChange={(e) => go({ ...v, [f.name]: e.target.value })}>
              <option value="">{f.any}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
      </div>
      {[...params].filter(([n]) => !names.includes(n)).map(([n, value]) => <input key={n} type="hidden" name={n} value={value} />)}
      <div className={s.status}>
        <span role="status">{pending ? "Updating…" : `${count} ${count === 1 ? noun[0] : noun[1]}`}</span>
        {active && <button type="button" className={s.linkbutton} onClick={() => go(Object.fromEntries(names.map((n) => [n, ""])))}>Clear filters</button>}
        <noscript><button className="button small">Apply</button></noscript>
      </div>
    </form>
  );
}
