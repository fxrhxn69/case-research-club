"use server";
import { z } from "zod";
import { enquiry, enquiryTopics, getDb } from "@/db";
import { parseForm, type FormState } from "@/lib/form";
import { allowPublicForm, tooMany } from "@/lib/throttle";
import { relations, supports, topics } from "@/components/public/enquiry-topics";
import { email, line, optional, text, trapped, typed } from "@/components/public/input";

export type EnquiryState = FormState & { sentTo?: string };

const schema = z.object({
  topic: z.enum(enquiryTopics, "Choose a topic"),
  name: line("Enter your name"),
  email,
  organisation: optional(160),
  link: optional(500),
  relation: optional(80),
  deadline: optional(80),
  interest: optional(200),
  message: text("Write a message", 4000),
}).superRefine((v, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  const t = topics[v.topic];
  if (t.needsOrganisation && !v.organisation) issue("organisation", `Enter your ${t.organisation!.toLowerCase()}`);
  if (v.topic === "takedown") {
    if (!/^(https?:\/\/|\/)\S+$/i.test(v.link)) issue("link", "Paste the address of the page, starting with https://");
    if (!relations.some((r) => r === v.relation)) issue("relation", "Choose one");
  }
});

/** Open to visitors, so there is deliberately no requireAction here. */
export async function sendEnquiry(_: EnquiryState, data: FormData): Promise<EnquiryState> {
  const bot = trapped(data);
  if (bot) return bot;
  const parsed = parseForm(schema, data);
  if ("state" in parsed) return parsed.state;
  const v = parsed.data;
  if (!(await allowPublicForm("enquiry", v.email))) return { ok: false, message: tooMany, values: typed(data) };
  // The table has one message column, so answers to topic questions go above the message.
  const chosen = v.interest.split(",").map((s) => s.trim()).filter((s) => supports.some((x) => x.name === s));
  const details = [
    v.topic === "takedown" && `Page: ${v.link}`,
    v.topic === "takedown" && `Connection: ${v.relation}`,
    v.topic === "media" && v.deadline && `Deadline: ${v.deadline}`,
    v.topic === "sponsorship" && chosen.length > 0 && `Interested in: ${chosen.join(", ")}`,
  ].filter(Boolean);
  await (await getDb()).insert(enquiry).values({
    topic: v.topic, name: v.name, email: v.email, organisation: (topics[v.topic].organisation && v.organisation) || null,
    message: [details.join("\n"), v.message].filter(Boolean).join("\n\n"),
  });
  return { ok: true, message: "Message saved", sentTo: v.email };
}
