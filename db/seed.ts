import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as s from "./schema";
import { caseStudies } from "../content/case-studies";

/** Fills an empty local database with labelled sample content. Runs on the local database, and from scripts/bootstrap.ts. */
export async function seed(db: PgliteDatabase<typeof s>) {
  if ((await db.select({ id: s.event.id }).from(s.event).limit(1)).length) return;
  const day = (n: number, hour = 9) => {
    const d = new Date(Date.now() + n * 864e5);
    d.setUTCHours(hour, 0, 0, 0);
    return d;
  };
  const sample = true;

  await db.insert(s.event).values([
    {
      slug: "sample-case-competition", title: "Sample case competition", type: "competition", sample, published: true,
      summary: "Teams receive one business problem and have a week to build and defend a recommendation.",
      body: "Every team works on the same case. The first round is a written submission. Shortlisted teams present to judges and answer their questions.\n\nThis is placeholder text. Replace it with the real brief, rules and judging criteria.",
      startsAt: day(30, 4), endsAt: day(30, 11), venue: "Venue to be confirmed", capacity: 40, teamMin: 2, teamMax: 4, registrationClosesAt: day(23, 17),
      schedule: [{ time: "10:00", title: "Case briefing" }, { time: "12:00", title: "Team presentations" }, { time: "16:00", title: "Results" }],
      prizes: [{ place: "Champion", prize: "To be confirmed" }, { place: "Runner-up", prize: "To be confirmed" }],
    },
    {
      slug: "sample-structuring-workshop", title: "Sample workshop: structuring a case", type: "workshop", sample, published: true,
      summary: "A practical session on turning a vague business problem into questions you can answer.",
      body: "Bring a pen and paper. You will break down two short cases, first alone and then in pairs.",
      startsAt: day(12, 9), endsAt: day(12, 11), venue: "Venue to be confirmed", capacity: 60, registrationClosesAt: day(11, 17),
      schedule: [{ time: "15:00", title: "Why structure matters" }, { time: "15:40", title: "Practice in pairs" }],
    },
    {
      slug: "sample-industry-talk", title: "Sample industry talk", type: "talk", sample, published: true,
      summary: "A past event, shown so you can see how recaps look.",
      body: "A guest speaker explained how evidence is used in day-to-day decisions.",
      startsAt: day(-40, 9), venue: "Venue name", recap: "Placeholder recap. Add what was discussed, what students asked and what they took away.",
    },
    {
      slug: "sample-intra-club-challenge", title: "Sample intra-club challenge", type: "competition", sample, published: true,
      summary: "A past competition, shown so you can see how results look.",
      body: "Teams had one afternoon to solve a short operations case.",
      startsAt: day(-90, 5), venue: "Venue name", teamMin: 2, teamMax: 3, recap: "Placeholder recap.",
      results: [{ place: "Champion", team: "Sample team A" }, { place: "Runner-up", team: "Sample team B" }],
    },
  ]);

  const positions = ["President", "Vice President", "General Secretary", "Head of Research", "Head of Events", "Head of Communications"];
  await db.insert(s.committeeMember).values(positions.map((position, i) => ({
    slug: `sample-member-${i + 1}`, name: `Member name ${i + 1}`, position, department: "Department", term: "Current term", sortOrder: i,
    bio: "Placeholder biography. Add interests, competition experience and what this person looks after.", sample,
  })));
  await db.insert(s.achievement).values([
    { competition: "Sample national competition", placement: "Champion", year: 2026, team: ["Member name 1", "Member name 2"], sample },
    { competition: "Sample marketing challenge", placement: "Runner-up", year: 2026, team: ["Member name 3"], sample },
    { competition: "Sample finance case", placement: "Finalist", year: 2025, team: ["Member name 4", "Member name 5"], sample },
  ]);
  await db.insert(s.competition).values([
    {
      slug: "sample-business-case", name: "Sample business case competition", organiser: "Organiser name", sample,
      summary: "A two-round strategy competition for undergraduate teams.", deadline: day(9, 17), startsAt: day(20), teamSize: "3 people",
      eligibility: "Undergraduate students. Replace with the organiser's rules.", tags: ["Retail", "Operations"],
      rounds: [{ title: "Round 1", detail: "Written submission" }, { title: "Final", detail: "Live presentation" }],
    },
    {
      slug: "sample-marketing-challenge", name: "Sample marketing challenge", organiser: "Organiser name", sample,
      summary: "Build a campaign plan for a product launch.", deadline: day(18, 17), startsAt: day(32), teamSize: "4 people",
      eligibility: "Open to all students.", tags: ["Education", "Marketing"], rounds: [{ title: "Round 1", detail: "Campaign deck" }],
    },
    {
      slug: "sample-finance-case", name: "Sample finance case", organiser: "Organiser name", sample,
      summary: "Analyse a set of accounts and recommend a course of action.", deadline: day(35, 17), startsAt: day(48), teamSize: "Individual",
      eligibility: "Open to all students.", tags: ["Retail", "Finance"], rounds: [{ title: "Single round", detail: "Timed case" }],
    },
  ]);

  const [canteen] = await db.insert(s.caseEntry).values([
    {
      slug: "sample-canteen-queue", title: "The canteen queue", summary: "A fictional canteen serves the same number of students but loses money at lunch.",
      body: "A university canteen serves about 600 meals a day. Lunch accounts for 400 of them, nearly all between 1:00 and 1:40.\n\nTwo counters are open all day. Staff report that students leave the queue when it passes the door. The manager is considering a third counter, which would cost 45,000 taka a month to run. The average meal sells for 80 taka and costs 55 taka to make.\n\nShould the canteen open a third counter? State what else you would need to know.",
      industry: "Food service", caseType: "Operations", difficulty: "beginner", year: 2026, permission: "cleared", status: "published", sample,
    },
    {
      slug: "sample-stationery-shop", title: "Two shops, one supplier", summary: "A fictional stationery business must choose between a second branch and online orders.",
      body: "A stationery shop near a campus earns most of its yearly profit in the first six weeks of each semester. The owner has 800,000 taka to invest.\n\nOption one is a second branch near another university. Option two is taking orders online and delivering to both campuses from the existing shop.\n\nRecommend one option and explain what would change your mind.",
      industry: "Retail", caseType: "Growth strategy", difficulty: "intermediate", year: 2026, permission: "cleared", status: "published", sample,
    },
    {
      slug: "sample-restricted-case", title: "Sample case from an outside competition", summary: "Shows how a case looks when the club does not yet have clear permission to share it.",
      competitionName: "Sample competition", organiser: "Organiser name", industry: "Education", caseType: "Marketing", difficulty: "advanced", year: 2025,
      permission: "unclear", status: "published", sample,
    },
  ]).returning();
  await db.insert(s.resource).values([
    {
      slug: "sample-issue-trees", kind: "guide", title: "Issue trees in ten minutes", topic: "Structure", level: "beginner", permission: "cleared", status: "published", sample,
      summary: "How to split one large question into smaller ones that do not overlap.",
      body: "Start with the question you must answer, written as one sentence. Split it into two to four parts that together cover everything and do not overlap.\n\nFor falling profit, begin with revenue and cost. Split revenue into price and volume. Stop splitting when a branch can be tested with evidence you can get.\n\nMark the branch you believe matters most, then look for evidence that would prove you wrong.",
    },
    {
      slug: "sample-market-sizing", kind: "guide", title: "Market sizing without panic", topic: "Analysis", level: "beginner", permission: "cleared", status: "published", sample,
      summary: "A repeatable way to estimate the size of a market from things you already know.",
      body: "Choose a starting population. Narrow it by who has the need, who can reach the product and who would pay. Multiply by how often they buy and what they pay.\n\nSay every assumption aloud. Then check the answer from a second direction, for example from the number of shops and their daily sales.",
    },
    {
      slug: "sample-operations-session", kind: "session", title: "Session: finding the bottleneck", topic: "Operations", caseId: canteen.id, heldAt: day(-20), speaker: "Speaker name",
      permission: "cleared", status: "published", sample, summary: "How to find the one step that limits everything else.",
      body: "A process moves only as fast as its slowest step. Adding capacity anywhere else changes nothing.\n\nTo find it, look for where work piles up. Measure the time per unit at each step during the busiest period, not the daily average. Fix that step cheaply first: move work off it, prepare ahead, or keep it from standing idle.",
    },
    {
      slug: "sample-deck", kind: "deck", title: "Deck: canteen queue recommendation", topic: "Operations", caseId: canteen.id, permission: "cleared", status: "published", sample,
      summary: "A sample solution that opens with the answer.",
      body: "Slide 1: Do not open a third counter. Prepay and batch first.\nSlide 2: The queue forms only between 1:00 and 1:40.\nSlide 3: A third counter needs 1,800 extra meals a month to break even.\nSlide 4: A two-week trial and how success is measured.",
    },
  ]);
  await db.insert(s.caseStudy).values(caseStudies.map((c) => ({
    slug: c.slug, title: c.title, summary: c.summary, insight: c.insight, topic: c.topic, authorName: c.author,
    sections: c.sections.map((x) => ({ heading: x.heading, body: x.body.join("\n\n") })), status: "published" as const, publishedAt: new Date(), sample,
  })));
}
