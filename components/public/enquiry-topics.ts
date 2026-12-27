// What each contact topic is called and which extra questions it asks. Shared by the form and the action.
export const topics = {
  sponsorship: { label: "Sponsor or partner with us", text: "Support an event, a session or the casebank.", organisation: "Company or organisation", needsOrganisation: true, message: "What would you like to do together?" },
  clubs: { label: "Work with us as a club", text: "Plan a joint session or competition.", organisation: "Club and university", needsOrganisation: true, message: "What are you planning, and when?" },
  media: { label: "Media", text: "Interviews, quotes and event coverage.", organisation: "Publication or outlet", needsOrganisation: true, message: "What is the story, and what do you need from us?" },
  membership: { label: "Membership", text: "Joining, applications and your account.", organisation: null, needsOrganisation: false, message: "What would you like to know?" },
  takedown: { label: "Ask us to remove something", text: "Cases, decks, photos or personal details.", organisation: "Organisation you represent", needsOrganisation: false, message: "What should be removed, and why?" },
  general: { label: "Something else", text: "Any other question.", organisation: null, needsOrganisation: false, message: "How can we help?" },
} as const;
export type Topic = keyof typeof topics;
export const isTopic = (t: string | null | undefined): t is Topic => !!t && Object.hasOwn(topics, t);

export const relations = ["I own the rights to it", "I represent the owner", "It shows or names me", "I am reporting it for someone else"] as const;

/** Things a partner can support. No packages or prices: the club agrees each one with the partner. */
export const supports = [
  { name: "Competitions", text: "Set a real problem for teams to solve, help judge the answers, or support prizes." },
  { name: "Workshops and talks", text: "Send someone who uses evidence at work to teach a skill or explain a decision." },
  { name: "Casebank", text: "Give us cases or decks with clear permission, so members can study them." },
  { name: "Event costs", text: "Help with a venue, printing or food for an event." },
] as const;
