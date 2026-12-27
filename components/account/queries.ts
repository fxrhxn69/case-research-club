import "server-only";
import { and, asc, desc, eq, gte, inArray, ne } from "drizzle-orm";
import { caseEntry, caseStudy, competition, event, eventRegistration, getDb, membershipApplication, practiceAttempt, resource, savedItem } from "@/db";
import { formatShortDate } from "@/lib/format";

// Everything here is read by the signed-in person's own id.
export const openCompetitions = async (limit: number) =>
  (await getDb()).select({ id: competition.id, slug: competition.slug, name: competition.name, organiser: competition.organiser, deadline: competition.deadline, sample: competition.sample })
    .from(competition).where(and(eq(competition.published, true), gte(competition.deadline, new Date()))).orderBy(asc(competition.deadline)).limit(limit);

export async function savedItems(userId: string) {
  const db = await getDb();
  const saved = await db.select().from(savedItem).where(eq(savedItem.userId, userId)).orderBy(desc(savedItem.createdAt)).limit(100);
  const ids = (kind: string) => saved.filter((s) => s.kind === kind).map((s) => s.itemId);
  const [competitions, cases, resources] = await Promise.all([
    db.select({ id: competition.id, slug: competition.slug, title: competition.name, deadline: competition.deadline, sample: competition.sample }).from(competition).where(and(inArray(competition.id, ids("competition")), eq(competition.published, true))),
    db.select({ id: caseEntry.id, slug: caseEntry.slug, title: caseEntry.title, sample: caseEntry.sample }).from(caseEntry).where(and(inArray(caseEntry.id, ids("case")), eq(caseEntry.status, "published"))),
    db.select({ id: resource.id, slug: resource.slug, title: resource.title, kind: resource.kind, sample: resource.sample }).from(resource).where(and(inArray(resource.id, ids("resource")), eq(resource.status, "published"))),
  ]);
  return saved.flatMap((s) => {
    const base = { savedId: s.id };
    if (s.kind === "competition") {
      const x = competitions.find((i) => i.id === s.itemId);
      return x ? [{ ...base, title: x.title, sample: x.sample, href: `/competitions/${x.slug}`, label: x.deadline > new Date() ? `Competition, closes ${formatShortDate(x.deadline)}` : "Competition, closed" }] : [];
    }
    if (s.kind === "case") {
      const x = cases.find((i) => i.id === s.itemId);
      return x ? [{ ...base, title: x.title, sample: x.sample, href: `/casebank/${x.slug}`, label: "Case" }] : [];
    }
    const x = resources.find((i) => i.id === s.itemId);
    return x ? [{ ...base, title: x.title, sample: x.sample, href: `/casebank/resources/${x.slug}`, label: x.kind[0].toUpperCase() + x.kind.slice(1) }] : [];
  });
}
export const registrations = async (userId: string) =>
  (await getDb()).select({ id: eventRegistration.id, status: eventRegistration.status, team: eventRegistration.teamName, at: eventRegistration.createdAt, slug: event.slug, title: event.title, startsAt: event.startsAt, venue: event.venue, published: event.published, sample: event.sample })
    .from(eventRegistration).innerJoin(event, eq(event.id, eventRegistration.eventId)).where(eq(eventRegistration.userId, userId)).orderBy(asc(event.startsAt));
export const applications = async (userId: string) =>
  (await getDb()).select({ id: membershipApplication.id, kind: membershipApplication.kind, status: membershipApplication.status, note: membershipApplication.reviewNote, at: membershipApplication.createdAt })
    .from(membershipApplication).where(eq(membershipApplication.userId, userId)).orderBy(desc(membershipApplication.createdAt));
export const studies = async (userId: string, unpublishedOnly = false) =>
  (await getDb()).select({ id: caseStudy.id, slug: caseStudy.slug, title: caseStudy.title, topic: caseStudy.topic, status: caseStudy.status, note: caseStudy.reviewNote, updatedAt: caseStudy.updatedAt })
    .from(caseStudy).where(and(eq(caseStudy.authorId, userId), unpublishedOnly ? ne(caseStudy.status, "published") : undefined)).orderBy(desc(caseStudy.updatedAt));
export const attempts = async (userId: string, limit: number) =>
  (await getDb()).select({ id: practiceAttempt.id, at: practiceAttempt.createdAt, feedback: practiceAttempt.feedback, title: caseEntry.title })
    .from(practiceAttempt).leftJoin(caseEntry, eq(caseEntry.id, practiceAttempt.caseId)).where(eq(practiceAttempt.userId, userId)).orderBy(desc(practiceAttempt.createdAt)).limit(limit);
export async function contributions(userId: string) {
  const db = await getDb();
  const [cases, resources] = await Promise.all([
    db.select({ id: caseEntry.id, slug: caseEntry.slug, title: caseEntry.title, status: caseEntry.status, at: caseEntry.createdAt }).from(caseEntry).where(eq(caseEntry.submittedBy, userId)),
    db.select({ id: resource.id, slug: resource.slug, title: resource.title, status: resource.status, at: resource.createdAt, kind: resource.kind }).from(resource).where(eq(resource.submittedBy, userId)),
  ]);
  return [...cases.map((x) => ({ ...x, label: "Case", href: `/casebank/${x.slug}` })), ...resources.map((x) => ({ ...x, label: x.kind[0].toUpperCase() + x.kind.slice(1), href: `/casebank/resources/${x.slug}` }))]
    .sort((a, b) => b.at.getTime() - a.at.getTime());
}
export const studyState = { draft: "Draft", submitted: "Waiting for review", changes: "Changes requested", published: "Published" };
export const reviewState = { submitted: "Waiting for review", published: "Published", rejected: "Not accepted" };
export const registrationState = { received: "Received", confirmed: "Confirmed", cancelled: "Cancelled" };
