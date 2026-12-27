import { asc, desc } from "drizzle-orm";
import Link from "next/link";
import { ButtonForm, ConfirmForm } from "@/components/admin/forms";
import { MemberTabs } from "@/components/admin/member-tabs";
import { admin as c, PageHead, SampleTag, Table } from "@/components/admin/ui";
import { committeeMember as m, getDb } from "@/db";
import { moveCommittee, retireTerm } from "@/lib/admin/actions/members";
import { one, type Search } from "@/lib/admin/queries";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Committee" };
export default async function Committee({ searchParams }: { searchParams: Search }) {
  await requirePage("admin", "/admin/members/committee");
  const list = await (await getDb()).select().from(m).orderBy(desc(m.isCurrent), desc(m.term), asc(m.sortOrder), asc(m.name));
  const groups = [...Map.groupBy(list, (p) => `${p.isCurrent}|${p.term}`).values()];
  return (
    <>
      <PageHead title="Members" text="At handover, retire the outgoing term, then add the new committee. Retired terms stay on the site as past committees." done={one((await searchParams).done)}>
        <Link className="button small" href="/admin/members/committee/new">Add person</Link>
      </PageHead>
      <MemberTabs current="committee" />
      {!groups.length && <p className={c.empty}>No committee yet. Add the first person to show them on the People page.</p>}
      {groups.map((people) => {
        const { term, isCurrent } = people[0];
        return (
          <section key={`${isCurrent}${term}`} className={c.block}>
            <div className={c.head}>
              <h2>{term}{isCurrent ? "" : " (past)"}</h2>
              {isCurrent && <ConfirmForm action={retireTerm} hidden={{ term }} trigger="Retire this term" title={`Retire ${term}?`} confirm="Retire term"
                text={`${people.length} ${people.length === 1 ? "person moves" : "people move"} to past committees. Their admin access does not change: update roles under Accounts and roles.`} />}
            </div>
            <Table caption={term} head={["Name", "Position", "Order"]} empty="" rows={people.map((p, i) => ({ key: p.id, cells: [
              <><Link href={`/admin/members/committee/${p.id}`}>{p.name}</Link><SampleTag show={p.sample} /></>,
              <>{p.position}{p.department && <span className={c.sub}>{p.department}</span>}</>,
              <div key="o" className={c.row}>
                <ButtonForm action={moveCommittee} hidden={{ id: p.id, by: "-1" }} label={`Move ${p.name} up`} disabled={i === 0}>Up</ButtonForm>
                <ButtonForm action={moveCommittee} hidden={{ id: p.id, by: "1" }} label={`Move ${p.name} down`} disabled={i === people.length - 1}>Down</ButtonForm>
              </div>,
            ] }))} />
          </section>
        );
      })}
    </>
  );
}
