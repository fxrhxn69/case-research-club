import type { Metadata } from "next";
import { Filters } from "@/components/casebank/filters";
import { Locked, ResourceRows } from "@/components/casebank/rows";
import s from "@/components/casebank/ui.module.css";
import { kindLabel, kinds, param } from "@/lib/casebank/labels";
import { listResources, resourceTopics, savedIds } from "@/lib/casebank/queries";
import { hasAccess, requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Resources" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Resources({ searchParams }: Props) {
  const user = await requirePage("registered", "/casebank/resources");
  const member = hasAccess(user, "member");
  const sp = await searchParams;
  const f = { q: param(sp.q), kind: param(sp.kind), topic: param(sp.topic) };
  const [items, topics, saved] = await Promise.all([listResources(f, member), resourceTopics(member), savedIds(user.id, "resource")]);
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Resources</h1>
        <p className="lead">{member ? "Guides, templates, decks and sessions, including everything reserved for members." : "Beginner guides that anyone with an account can read."}</p>
      </div>
      <Filters search="Search resources" count={items.length} noun={["resource", "resources"]} fields={[
        { name: "kind", label: "Type", any: "All types", options: kinds.map((k) => ({ value: k, label: kindLabel[k] })) },
        { name: "topic", label: "Topic", any: "All topics", options: topics.map((t) => ({ value: t, label: t })) },
      ]} />
      {items.length ? <ResourceRows items={items} saved={saved} member={member} />
        : <p className={s.empty}>{f.q || f.kind || f.topic ? "Nothing matches. Try fewer words or clear the filters." : "No resources have been published yet."}</p>}
      {!member && <div style={{ marginTop: "3rem" }}><Locked title="More for members">Decks, templates, recordings and advanced guides open when an executive approves your membership.</Locked></div>}
    </div>
  );
}
