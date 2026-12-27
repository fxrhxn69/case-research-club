import type { Metadata } from "next";
import { Filters } from "@/components/casebank/filters";
import { Locked, ResourceRows } from "@/components/casebank/rows";
import s from "@/components/casebank/ui.module.css";
import { param } from "@/lib/casebank/labels";
import { listResources, savedIds } from "@/lib/casebank/queries";
import { hasAccess, requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Sessions" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Sessions({ searchParams }: Props) {
  const user = await requirePage("registered", "/casebank/sessions");
  const member = hasAccess(user, "member");
  const q = param((await searchParams).q);
  const [items, saved] = await Promise.all([listResources({ q, sessions: true }, member), savedIds(user.id, "resource")]);
  return (
    <div className="wrap page">
      <div className="page-head"><h1>Sessions</h1><p className="lead">Club sessions, newest first. {member ? "Open one for the recording and notes." : "Members can open recordings and notes."}</p></div>
      <Filters search="Search sessions" count={items.length} noun={["session", "sessions"]} fields={[]} />
      {items.length ? <ResourceRows items={items} saved={saved} member={member} /> : <p className={s.empty}>{q ? "No session matches that search." : "No sessions have been published yet. Recordings will appear here after each one."}</p>}
      {!member && <div style={{ marginTop: "3rem" }}><Locked title="Watch the recordings">Recordings and notes open when an executive approves your membership.</Locked></div>}
    </div>
  );
}
