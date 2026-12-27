import "server-only";
import { and, asc, count, desc, eq, inArray, isNotNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { caseEntry as c, competition, getDb, resource as r, savedItem } from "@/db";
import { slugify } from "@/lib/format";
import { difficulties, kinds, stripNote } from "./labels";

// Plain Postgres full-text search: no extensions, so it runs the same on PGlite and a hosted database.
// Restricted text must never affect what a registered user can find, so `body` is searched only for members.
const caseVector = (member: boolean) => sql`(
  setweight(to_tsvector('english', ${c.title}), 'A') ||
  setweight(to_tsvector('english', ${c.industry} || ' ' || ${c.caseType} || ' ' || coalesce(${c.competitionName}, '') || ' ' || coalesce(${c.organiser}, '')), 'B') ||
  setweight(to_tsvector('english', ${c.summary}), 'B')
  ${member ? sql`|| setweight(to_tsvector('english', case when ${c.permission} = 'cleared' then ${c.body} else '' end), 'D')` : sql``})`;
const resourceVector = (member: boolean) => sql`(
  setweight(to_tsvector('english', ${r.title}), 'A') ||
  setweight(to_tsvector('english', ${r.topic} || ' ' || ${r.summary} || ' ' || coalesce(${r.speaker}, '')), 'B')
  ${member ? sql`|| setweight(to_tsvector('english', case when ${r.permission} = 'cleared' then ${r.body} else '' end), 'D')` : sql``})`;
/** Matches any word of a question, rather than all of them. */
const anyWord = (text: string) => sql`replace(plainto_tsquery('english', ${text}::text)::text, '&', '|')::tsquery`;
const like = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

const published = eq(c.status, "published");
const cleared = eq(c.permission, "cleared");
const rPublished = eq(r.status, "published");

/** Safe for any signed-in user. Never add body or fileUrl here. */
const caseCard = {
  id: c.id, slug: c.slug, title: c.title, summary: c.summary, industry: c.industry, caseType: c.caseType, difficulty: c.difficulty,
  year: c.year, competitionName: c.competitionName, organiser: c.organiser, sourceUrl: c.sourceUrl, permission: c.permission, sample: c.sample,
};
const resourceCard = {
  id: r.id, slug: r.slug, kind: r.kind, title: r.title, summary: r.summary, topic: r.topic, level: r.level, heldAt: r.heldAt,
  speaker: r.speaker, permission: r.permission, sample: r.sample, caseId: r.caseId,
};
export type ResourceCard = Pick<typeof r.$inferSelect, keyof typeof resourceCard>;
export type CaseCard = Pick<typeof c.$inferSelect, keyof typeof caseCard>;

export async function listCases(f: { q?: string; industry?: string; type?: string; difficulty?: string; year?: string }, member: boolean): Promise<CaseCard[]> {
  const where: (SQL | undefined)[] = [published];
  if (f.industry) where.push(eq(c.industry, f.industry));
  if (f.type) where.push(eq(c.caseType, f.type));
  const level = difficulties.find((d) => d === f.difficulty);
  if (level) where.push(eq(c.difficulty, level));
  if (f.year && /^\d{4}$/.test(f.year)) where.push(eq(c.year, Number(f.year)));
  const db = await getDb();
  if (!f.q) return db.select(caseCard).from(c).where(and(...where)).orderBy(sql`${c.year} desc nulls last`, asc(c.title));
  const query = sql`websearch_to_tsquery('english', ${f.q}::text)`;
  where.push(or(sql`${caseVector(member)} @@ ${query}`, sql`${c.title} ilike ${like(f.q)}`));
  return db.select(caseCard).from(c).where(and(...where)).orderBy(desc(sql`ts_rank(${caseVector(member)}, ${query})`), asc(c.title));
}
export async function caseFacets() {
  const rows = await (await getDb()).selectDistinct({ industry: c.industry, type: c.caseType, year: c.year }).from(c).where(published);
  const set = (v: string[]) => [...new Set(v)].sort();
  return { industries: set(rows.map((x) => x.industry)), types: set(rows.map((x) => x.type)), years: set(rows.flatMap((x) => (x.year ? [String(x.year)] : []))).reverse() };
}
/** Real entries only: sample rows are not counted in public. */
export async function publicCounts() {
  const db = await getDb();
  const [[cases], byKind] = await Promise.all([
    db.select({ n: count() }).from(c).where(and(published, eq(c.sample, false))),
    db.select({ kind: r.kind, n: count() }).from(r).where(and(rPublished, eq(r.sample, false))).groupBy(r.kind),
  ]);
  const of = (k: string) => byKind.find((x) => x.kind === k)?.n ?? 0;
  return { cases: cases.n, guides: of("guide") + of("template"), decks: of("deck"), sessions: of("session") };
}
export async function getCase(slug: string): Promise<CaseCard | undefined> {
  return (await (await getDb()).select(caseCard).from(c).where(and(eq(c.slug, slug), published)))[0];
}
/** Full text. Call only for members. Returns nothing unless permission is cleared. */
export async function getCaseContent(slug: string) {
  const [row] = await (await getDb()).select({ id: c.id, slug: c.slug, title: c.title, body: c.body, fileUrl: c.fileUrl }).from(c).where(and(eq(c.slug, slug), published, cleared));
  return row && { ...row, body: stripNote(row.body) };
}
export async function practiceCases() {
  return (await getDb()).select(caseCard).from(c).where(and(published, cleared, ne(c.body, ""))).orderBy(asc(c.title));
}

/**
 * Similar cases without AI. A shared industry or case type scores 3 each; shared words add up to 2.
 * Each result says why it matched.
 */
export async function matchCases({ tags, text, exclude = [], limit = 4 }: { tags: string[]; text: string; exclude?: string[]; limit?: number }) {
  const t = tags.map((x) => x.trim().toLowerCase()).filter(Boolean);
  const words = sql<number>`least(ts_rank(${caseVector(false)}, ${anyWord(text)}) * 4, 2)`;
  const inTags = (col: typeof c.industry | typeof c.caseType) => (t.length ? sql<number>`case when ${inArray(sql`lower(${col})`, t)} then 3 else 0 end` : sql<number>`0`);
  const score = sql<number>`(${inTags(c.industry)} + ${inTags(c.caseType)} + ${words})`;
  const rows = await (await getDb()).select({ ...caseCard, score }).from(c)
    .where(and(published, exclude.length ? notInArray(c.id, exclude) : undefined, sql`${score} > 0.5`)).orderBy(desc(score), asc(c.title)).limit(limit);
  return rows.map(({ score: _, ...x }) => {
    const why = [t.includes(x.industry.toLowerCase()) && x.industry, t.includes(x.caseType.toLowerCase()) && x.caseType].filter(Boolean);
    return { ...x, why: why.length ? `Matches ${why.join(" and ")}` : "Similar wording" };
  });
}

export async function listResources(f: { q?: string; kind?: string; topic?: string; sessions?: boolean }, member: boolean): Promise<ResourceCard[]> {
  const where: (SQL | undefined)[] = [rPublished];
  // Session titles are listed for everyone signed in. Other member resources are not.
  if (!member && !f.sessions) where.push(eq(r.level, "beginner"));
  if (f.sessions) where.push(eq(r.kind, "session"));
  const kind = kinds.find((k) => k === f.kind);
  if (kind) where.push(eq(r.kind, kind));
  if (f.topic) where.push(eq(r.topic, f.topic));
  const order = f.sessions ? [sql`${r.heldAt} desc nulls last`] : [asc(r.title)];
  if (f.q) {
    const query = sql`websearch_to_tsquery('english', ${f.q}::text)`;
    where.push(or(sql`${resourceVector(member)} @@ ${query}`, sql`${r.title} ilike ${like(f.q)}`));
    order.unshift(sql`ts_rank(${resourceVector(member)}, ${query}) desc`);
  }
  return (await getDb()).select(resourceCard).from(r).where(and(...where)).orderBy(...order);
}
export async function resourceTopics(member: boolean) {
  const rows = await (await getDb()).selectDistinct({ topic: r.topic }).from(r).where(and(rPublished, member ? undefined : eq(r.level, "beginner"))).orderBy(r.topic);
  return rows.map((x) => x.topic);
}
export async function getResource(slug: string): Promise<ResourceCard | undefined> {
  return (await (await getDb()).select(resourceCard).from(r).where(and(eq(r.slug, slug), rPublished)))[0];
}
/** Check level and role before calling this. Returns nothing unless permission is cleared. */
export async function getResourceContent(id: string) {
  const [row] = await (await getDb()).select({ body: r.body, url: r.url }).from(r).where(and(eq(r.id, id), rPublished, eq(r.permission, "cleared")));
  return row && { ...row, body: stripNote(row.body) };
}
export async function caseTitleById(id: string) {
  return (await (await getDb()).select({ slug: c.slug, title: c.title }).from(c).where(and(eq(c.id, id), published)))[0];
}
/** Decks, sessions and guides tied to these cases or covering these topics. */
export async function relatedResources(caseIds: string[], topics: string[] = []): Promise<ResourceCard[]> {
  const t = topics.map((x) => x.toLowerCase());
  const linked = caseIds.length ? inArray(r.caseId, caseIds) : undefined;
  const topical = t.length ? inArray(sql`lower(${r.topic})`, t) : undefined;
  if (!linked && !topical) return [];
  return (await getDb()).select(resourceCard).from(r).where(and(rPublished, or(linked, topical))).orderBy(asc(r.title)).limit(24);
}
/** "Example Cup 2025" and "Example Cup 2026" count as the same competition. */
export async function sameCompetitionCases(name: string): Promise<CaseCard[]> {
  const norm = (v: unknown) => sql`regexp_replace(lower(${v}::text), '[0-9[:space:][:punct:]]+', '', 'g')`;
  return (await getDb()).select(caseCard).from(c)
    .where(and(published, isNotNull(c.competitionName), sql`${norm(name)} <> ''`, sql`${norm(c.competitionName)} = ${norm(name)}`)).orderBy(sql`${c.year} desc nulls last`);
}

export async function savedIds(userId: string, kind: "competition" | "case" | "resource") {
  const rows = await (await getDb()).select({ id: savedItem.itemId }).from(savedItem).where(and(eq(savedItem.userId, userId), eq(savedItem.kind, kind)));
  return new Set(rows.map((x) => x.id));
}

// ---- Competitions ----
const publicCompetition = { slug: competition.slug, name: competition.name, organiser: competition.organiser, deadline: competition.deadline, sample: competition.sample };
/** What visitors may see. */
export async function nextCompetitions(limit: number) {
  return (await getDb()).select(publicCompetition).from(competition)
    .where(and(eq(competition.published, true), sql`${competition.deadline} >= now()`)).orderBy(asc(competition.deadline)).limit(limit);
}
export async function getPublicCompetition(slug: string) {
  return (await (await getDb()).select(publicCompetition).from(competition).where(and(eq(competition.slug, slug), eq(competition.published, true))))[0];
}
/** Signed-in users only. */
export async function allCompetitions() {
  return (await getDb()).select().from(competition).where(eq(competition.published, true)).orderBy(asc(competition.deadline));
}
/** Signed-in users only. */
export async function getCompetition(slug: string) {
  return (await (await getDb()).select().from(competition).where(and(eq(competition.slug, slug), eq(competition.published, true))))[0];
}

// ---- Material for the AI, or for a plain list when the AI is off ----
export type Found = { kind: "case" | "resource"; slug: string; title: string; summary: string; text: string };
const BUDGET = 24_000; // characters sent per question, about 6,000 tokens

/** Published and cleared material only, for members. Long texts are reduced to the passages that share words with the question. */
export async function retrieve(question: string): Promise<Found[]> {
  const db = await getDb();
  const query = anyWord(question);
  const cRank = sql<number>`ts_rank(${caseVector(true)}, ${query})`;
  const rRank = sql<number>`ts_rank(${resourceVector(true)}, ${query})`;
  const [cases, resources, termRow] = await Promise.all([
    db.select({ slug: c.slug, title: c.title, summary: c.summary, body: c.body, rank: cRank }).from(c)
      .where(and(published, cleared, sql`${caseVector(true)} @@ ${query}`)).orderBy(desc(cRank)).limit(6),
    db.select({ slug: r.slug, title: r.title, summary: r.summary, body: r.body, rank: rRank }).from(r)
      .where(and(rPublished, eq(r.permission, "cleared"), sql`${resourceVector(true)} @@ ${query}`)).orderBy(desc(rRank)).limit(6),
    db.select({ terms: sql<string>`array_to_string(tsvector_to_array(to_tsvector('english', ${question}::text)), ' ')` }).from(sql`(select 1) as one`),
  ]);
  const terms = (termRow[0]?.terms ?? "").split(" ").filter(Boolean);
  const docs = [...cases.map((x) => ({ ...x, kind: "case" as const })), ...resources.map((x) => ({ ...x, kind: "resource" as const }))]
    .sort((a, b) => Number(b.rank) - Number(a.rank)).slice(0, 6);
  const parts = docs.flatMap((d, doc) => passages(stripNote(d.body)).map((text, i) => {
    const low = text.toLowerCase();
    return { doc, i, text, score: terms.filter((w) => low.includes(w)).length };
  })).sort((a, b) => b.score - a.score || a.doc - b.doc || a.i - b.i);
  let left = BUDGET;
  const kept = parts.filter((p) => p.text.length <= left && ((left -= p.text.length), true));
  return docs.map(({ kind, slug, title, summary }, doc) => ({
    kind, slug, title, summary,
    text: [summary, ...kept.filter((p) => p.doc === doc).sort((a, b) => a.i - b.i).map((p) => p.text)].join("\n\n"),
  }));
}
function passages(body: string) {
  const out: string[] = [];
  for (const para of body.split(/\n\s*\n/)) for (let i = 0; i < para.length; i += 1500) out.push(para.slice(i, i + 1500));
  return out.filter((p) => p.trim());
}

/** The random end keeps slugs unique, and gives titles without Latin letters a usable address. */
export const newSlug = (title: string, fallback: string) => `${slugify(title).slice(0, 70) || fallback}-${crypto.randomUUID().slice(0, 6)}`;
