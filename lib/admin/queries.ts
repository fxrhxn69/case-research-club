import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { aiUsage, caseEntry, caseStudy, enquiry, getDb, membershipApplication, resource } from "@/db";

/** What is waiting for an executive. Shared by the navigation and the overview. */
export const pendingCounts = cache(async () => {
  const db = await getDb();
  const [applications, cases, resources, studies, enquiries, flagged] = await Promise.all([
    db.$count(membershipApplication, eq(membershipApplication.status, "pending")),
    db.$count(caseEntry, eq(caseEntry.status, "submitted")),
    db.$count(resource, eq(resource.status, "submitted")),
    db.$count(caseStudy, eq(caseStudy.status, "submitted")),
    db.$count(enquiry, eq(enquiry.status, "new")),
    db.$count(aiUsage, eq(aiUsage.flagged, true)),
  ]);
  return { applications, cases, resources, studies, enquiries, flagged };
});

/** Admins named in ADMIN_EMAILS get the role on every request, so the stored role has no effect for them. */
export const isEnvAdmin = (email: string) =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());

/** Search text as a LIKE pattern, with its wildcards taken literally. */
export const contains = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
export type Search = Promise<Record<string, string | string[] | undefined>>;
