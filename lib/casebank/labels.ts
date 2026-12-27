// Shared by server and browser code. Keep it free of server imports.
export const difficulties = ["beginner", "intermediate", "advanced"] as const;
export const difficultyLabel: Record<(typeof difficulties)[number], string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
export const kinds = ["guide", "template", "deck", "session"] as const;
export const kindLabel: Record<(typeof kinds)[number], string> = { guide: "Guide", template: "Template", deck: "Deck", session: "Session" };
export const studyTopics = ["Strategy", "Operations", "Marketing", "Finance", "People", "Technology", "Economics", "Society"] as const;
export const studyStatus = { draft: "Draft", submitted: "Waiting for review", changes: "Changes requested", published: "Published" } as const;
export const studyLimits = { title: 120, summary: 300, insight: 300, heading: 120, body: 8000, sections: 12 } as const;

/** Limits and cleans text from a URL parameter. */
export const param = (v: string | string[] | undefined, max = 200) => (typeof v === "string" ? v.replaceAll("\0", "").trim().slice(0, max) : "");

// Members describe source and permission when they contribute. There is no column for this yet, so it sits at the top
// of the body, which stays hidden until permission is "cleared". stripNote() keeps it off every page and out of the AI.
const OPEN = "[Note for the reviewer: delete before publishing]";
const CLOSE = "[End of note]";
export const withNote = (lines: string[], body: string) => `${OPEN}\n${lines.join("\n").replaceAll(CLOSE, "")}\n${CLOSE}\n\n${body}`;
export function stripNote(body: string) {
  const end = body.indexOf(CLOSE);
  return body.startsWith(OPEN) && end > -1 ? body.slice(end + CLOSE.length).trim() : body;
}
