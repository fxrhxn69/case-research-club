import { bigint, boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const ts = (name: string) => timestamp(name, { withTimezone: true });
/** Marks placeholder content. The UI must label anything where this is true. */
const sample = () => boolean("sample").notNull().default(false);

export type Role = "registered" | "member" | "alumni" | "admin";
export type Permission = "cleared" | "unclear" | "denied";

// ---- Better Auth tables ----
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
  // Server-controlled. Never accept these two from a form.
  role: text("role").$type<Role>().notNull().default("registered"),
  slug: text("slug").unique(),
  // Profile
  department: text("department"),
  batch: text("batch"),
  bio: text("bio"),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  linkedin: text("linkedin"),
  directoryVisible: boolean("directory_visible").notNull().default(false),
});
export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: ts("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});
export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: ts("access_token_expires_at"),
  refreshTokenExpiresAt: ts("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});
export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

// ---- Membership and people ----
export const membershipApplication = pgTable("membership_application", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"member" | "alumni">().notNull().default("member"),
  studentId: text("student_id").notNull(),
  department: text("department").notNull(),
  batch: text("batch").notNull(),
  reason: text("reason").notNull(),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  reviewNote: text("review_note"),
  reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
  reviewedAt: ts("reviewed_at"),
  createdAt: created(),
});
export const committeeMember = pgTable("committee_member", {
  id: id(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  position: text("position").notNull(),
  department: text("department"),
  term: text("term").notNull(), // e.g. "2026-27"
  photoUrl: text("photo_url"),
  linkedin: text("linkedin"),
  bio: text("bio"),
  sortOrder: integer("sort_order").notNull().default(0),
  isCurrent: boolean("is_current").notNull().default(true),
  sample: sample(),
});
export const achievement = pgTable("achievement", {
  id: id(),
  competition: text("competition").notNull(),
  placement: text("placement").notNull(),
  year: integer("year").notNull(),
  team: jsonb("team").$type<string[]>().notNull().default([]),
  description: text("description"),
  sample: sample(),
});
export const partner = pgTable("partner", {
  id: id(),
  name: text("name").notNull(),
  url: text("url"),
  logoUrl: text("logo_url"),
  description: text("description"),
  sample: sample(),
});

// ---- Events ----
export const event = pgTable("event", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  type: text("type").$type<"competition" | "workshop" | "talk" | "social">().notNull(),
  summary: text("summary").notNull(),
  body: text("body").notNull().default(""), // paragraphs separated by blank lines
  startsAt: ts("starts_at").notNull(),
  endsAt: ts("ends_at"),
  venue: text("venue"),
  coverUrl: text("cover_url"),
  capacity: integer("capacity"),
  teamMin: integer("team_min").notNull().default(1),
  teamMax: integer("team_max").notNull().default(1),
  registrationClosesAt: ts("registration_closes_at"), // null: no registration on the site
  schedule: jsonb("schedule").$type<{ time: string; title: string }[]>().notNull().default([]),
  prizes: jsonb("prizes").$type<{ place: string; prize: string }[]>().notNull().default([]),
  results: jsonb("results").$type<{ place: string; team: string }[]>().notNull().default([]),
  gallery: jsonb("gallery").$type<{ url: string; alt: string }[]>().notNull().default([]),
  recap: text("recap"),
  published: boolean("published").notNull().default(false),
  sample: sample(),
  createdAt: created(),
});
export const eventRegistration = pgTable("event_registration", {
  id: id(),
  eventId: text("event_id").notNull().references(() => event.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  institution: text("institution").notNull(),
  teamName: text("team_name"),
  teammates: jsonb("teammates").$type<{ name: string; email: string }[]>().notNull().default([]),
  status: text("status").$type<"received" | "confirmed" | "cancelled">().notNull().default("received"),
  createdAt: created(),
}, (t) => [uniqueIndex("one_registration_per_email").on(t.eventId, t.email)]);

// ---- Competitions run by others ----
export const competition = pgTable("competition", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  organiser: text("organiser").notNull(),
  summary: text("summary").notNull(),
  deadline: ts("deadline").notNull(),
  startsAt: ts("starts_at"),
  teamSize: text("team_size"),
  eligibility: text("eligibility"),
  rounds: jsonb("rounds").$type<{ title: string; detail: string }[]>().notNull().default([]),
  officialUrl: text("official_url"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]), // match against caseEntry industry/caseType
  published: boolean("published").notNull().default(true),
  sample: sample(),
  createdAt: created(),
});

// ---- Casebank ----
export const caseEntry = pgTable("case_entry", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull(), // registered users may read this
  body: text("body").notNull().default(""), // members only, and only when permission is "cleared"
  fileUrl: text("file_url"), // same rule as body
  competitionName: text("competition_name"),
  organiser: text("organiser"),
  year: integer("year"),
  industry: text("industry").notNull(),
  caseType: text("case_type").notNull(),
  difficulty: text("difficulty").$type<"beginner" | "intermediate" | "advanced">().notNull(),
  sourceUrl: text("source_url"),
  permission: text("permission").$type<Permission>().notNull().default("unclear"),
  status: text("status").$type<"submitted" | "published" | "rejected">().notNull().default("submitted"),
  submittedBy: text("submitted_by").references(() => user.id, { onDelete: "set null" }),
  sample: sample(),
  createdAt: created(),
});
export const resource = pgTable("resource", {
  id: id(),
  slug: text("slug").notNull().unique(),
  kind: text("kind").$type<"guide" | "template" | "deck" | "session">().notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  body: text("body").notNull().default(""), // notes or transcript, searched by the AI
  url: text("url"),
  topic: text("topic").notNull(),
  level: text("level").$type<"beginner" | "member">().notNull().default("member"), // beginner: any signed-in user
  caseId: text("case_id").references(() => caseEntry.id, { onDelete: "set null" }),
  heldAt: ts("held_at"), // sessions
  speaker: text("speaker"),
  permission: text("permission").$type<Permission>().notNull().default("unclear"),
  status: text("status").$type<"submitted" | "published" | "rejected">().notNull().default("submitted"),
  submittedBy: text("submitted_by").references(() => user.id, { onDelete: "set null" }),
  sample: sample(),
  createdAt: created(),
});
export const savedItem = pgTable("saved_item", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"competition" | "case" | "resource">().notNull(),
  itemId: text("item_id").notNull(),
  createdAt: created(),
}, (t) => [uniqueIndex("one_save_per_item").on(t.userId, t.kind, t.itemId)]);

// ---- Member-written case studies (public once published) ----
export const caseStudy = pgTable("case_study", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  insight: text("insight").notNull(),
  topic: text("topic").notNull(),
  sections: jsonb("sections").$type<{ heading: string; body: string }[]>().notNull().default([]),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  status: text("status").$type<"draft" | "submitted" | "changes" | "published">().notNull().default("draft"),
  reviewNote: text("review_note"),
  publishedAt: ts("published_at"),
  sample: sample(),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

// ---- AI ----
export type Feedback = {
  scores: { area: "Structure" | "Analysis" | "Feasibility" | "Presentation"; score: number; comment: string }[];
  strengths: string[];
  improvements: string[];
  nextStep: string;
};
export const practiceAttempt = pgTable("practice_attempt", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  caseId: text("case_id").references(() => caseEntry.id, { onDelete: "set null" }),
  answer: text("answer").notNull(),
  feedback: jsonb("feedback").$type<Feedback>(),
  createdAt: created(),
});
export const aiUsage = pgTable("ai_usage", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"ask" | "practice">().notNull(),
  question: text("question"),
  answer: text("answer"),
  sources: jsonb("sources").$type<{ kind: "case" | "resource"; slug: string; title: string }[]>().notNull().default([]),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  flagged: boolean("flagged").notNull().default(false),
  createdAt: created(),
}, (t) => [index("ai_usage_user_time").on(t.userId, t.createdAt)]);

// ---- Enquiries ----
export const enquiryTopics = ["sponsorship", "clubs", "media", "membership", "takedown", "general"] as const;
export const enquiry = pgTable("enquiry", {
  id: id(),
  topic: text("topic").$type<(typeof enquiryTopics)[number]>().notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  organisation: text("organisation"),
  message: text("message").notNull(),
  status: text("status").$type<"new" | "in progress" | "closed">().notNull().default("new"),
  assignee: text("assignee"),
  createdAt: created(),
});
/** Editable site text, by key. Defaults live beside the page that reads them. */
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

// ---- Abuse protection ----
/** Used by Better Auth for login attempts. */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
/** Used by lib/throttle.ts. Keys are hashed, so no IP addresses are stored. */
export const throttle = pgTable("throttle", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: ts("reset_at").notNull(),
});
