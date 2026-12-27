import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { achievement, getDb } from "@/db";
import { AchievementList } from "@/components/public/achievement-list";
import shared from "@/components/public/public.module.css";

export const metadata: Metadata = { title: "Achievements", description: "Competition results by Case Research Club teams." };

export default async function Achievements() {
  const rows = await (await getDb()).select().from(achievement).orderBy(desc(achievement.year), asc(achievement.competition));
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Achievements</h1>
        <div>
          <p className="lead">Where our teams have competed and how they placed.</p>
          <Link href="/competitions" className="text-link">Find your next competition</Link>
        </div>
      </div>
      {rows.length ? <AchievementList rows={rows} />
        : <div className={`${shared.empty} notice`}><strong>No results yet</strong>Results appear here by year, with the team and its placement, once the club adds them.</div>}
    </div>
  );
}
