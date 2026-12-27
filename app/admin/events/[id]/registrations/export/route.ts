import { asc, eq } from "drizzle-orm";
import { event, eventRegistration as r, getDb } from "@/db";
import { toCsv } from "@/lib/admin/csv";
import { formatDateTime } from "@/lib/format";
import { requireAction } from "@/lib/session";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAction("admin");
  } catch {
    return new Response("Not allowed", { status: 403 });
  }
  const { id } = await params;
  const db = await getDb();
  const [e] = await db.select({ slug: event.slug }).from(event).where(eq(event.id, id));
  if (!e) return new Response("Not found", { status: 404 });
  const list = await db.select().from(r).where(eq(r.eventId, id)).orderBy(asc(r.createdAt));
  const csv = toCsv([
    ["Name", "Email", "Phone", "Institution", "Team", "Teammates", "Status", "Registered (Dhaka time)"],
    ...list.map((x) => [x.name, x.email, x.phone, x.institution, x.teamName, x.teammates.map((t) => `${t.name} (${t.email})`).join("; "), x.status, formatDateTime(x.createdAt)]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `attachment; filename="${e.slug.replace(/[^a-z0-9-]/g, "")}-registrations.csv"`,
    },
  });
}
