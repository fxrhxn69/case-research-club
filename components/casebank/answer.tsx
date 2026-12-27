// Source list idea: numbered markers tied to a list under the answer, as in 21st.dev/@rmahammad/components/source-citation-rail.
import Link from "next/link";
import type { AskSource } from "@/lib/ai/events";
import { paragraphs } from "@/lib/format";
import a from "./ai.module.css";
import ui from "./ui.module.css";

export const sourceHref = (x: Pick<AskSource, "kind" | "slug">) => (x.kind === "case" ? `/casebank/${x.slug}` : `/casebank/resources/${x.slug}`);
/** Plain text only: the model's output is never treated as HTML, and only checked citations become links. */
export function AnswerText({ text, sources, id }: { text: string; sources: AskSource[]; id: string }) {
  return (
    <div className={a.body}>
      {paragraphs(text).map((p, i) => (
        <p key={i}>
          {p.split(/(\[\d+\])/).map((part, j) => {
            const n = /^\[(\d+)\]$/.exec(part)?.[1];
            const src = n && sources[Number(n) - 1];
            return src ? <a key={j} className={a.cite} href={`#${id}-${n}`} aria-label={`Source ${n}: ${src.title}`}>{n}</a> : part;
          })}
        </p>
      ))}
    </div>
  );
}
export function SourceList({ sources, id }: { sources: AskSource[]; id: string }) {
  if (!sources.length) return null;
  return (
    <section aria-label="Sources">
      <h3 className={ui.h3}>Sources</h3>
      <ol className={a.sources}>{sources.map((x, i) => <li key={i} id={`${id}-${i + 1}`}><Link href={sourceHref(x)}>{x.title}</Link></li>)}</ol>
    </section>
  );
}
