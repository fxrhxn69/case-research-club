// Sample entries. Replace with member-written case studies before launch.
export type CaseStudy = {
  slug: string;
  title: string;
  summary: string;
  insight: string;
  topic: string;
  author: string;
  readingMinutes: number;
  sections: { heading: string; body: string[] }[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "the-tea-stall-that-sold-time",
    title: "The tea stall that sold time",
    summary:
      "A fictional campus tea stall loses its lunch crowd. The obvious answer is price. The queue says otherwise.",
    insight: "Customers were not leaving over price. They were leaving because the queue outlasted their break.",
    topic: "Operations",
    author: "Member name",
    readingMinutes: 4,
    sections: [
      {
        heading: "The situation",
        body: [
          "A tea stall beside a university gate has been busy for years. This semester, lunchtime sales have dropped while morning and evening sales have held steady. The owner believes a cheaper stall across the road is taking customers and plans to cut prices.",
        ],
      },
      {
        heading: "What the evidence shows",
        body: [
          "If price were the cause, sales should fall at every hour, because the rival is cheaper all day. They fall only at lunch.",
          "Lunch is also when the new class routine puts every department on break together. The same number of people now arrive in one short burst, and the stall still has one person taking orders, making tea and handling change.",
        ],
      },
      {
        heading: "Recommendation",
        body: [
          "Keep the price. Take payment before the rush with prepaid tokens, brew in batches ahead of the break, and move the snacks to a self-service shelf. Each change shortens the queue without adding a full-time worker.",
          "The test is simple: run it for two weeks and count how many people join the queue and then leave it.",
        ],
      },
    ],
  },
  {
    slug: "a-bookshop-with-too-many-books",
    title: "A bookshop with too many books",
    summary:
      "A fictional bookshop doubles its range and sees profit fall. This study follows the cash through the shelves.",
    insight: "The shop did not have a sales problem. Its cash was sitting on shelves that nobody visited.",
    topic: "Finance",
    author: "Member name",
    readingMinutes: 3,
    sections: [
      {
        heading: "The situation",
        body: [
          "A neighbourhood bookshop doubles the number of titles it carries. Sales rise a little, but the owner is now struggling to pay suppliers on time.",
        ],
      },
      {
        heading: "What the evidence shows",
        body: [
          "Textbooks sell quickly and predictably. Most of the new titles sell one copy or none. Both were paid for up front, so the slow titles hold cash that the fast ones would have returned within weeks.",
        ],
      },
      {
        heading: "Recommendation",
        body: [
          "Rank titles by how quickly they return cash, not by margin alone. Return or discount the slowest group, and offer rare titles by pre-order so that the customer funds the purchase.",
        ],
      },
    ],
  },
  {
    slug: "who-is-the-app-for",
    title: "Who is the app for?",
    summary:
      "A fictional tutoring app has plenty of sign-ups and few paying users. The person who downloads is not the person who pays.",
    insight: "Students chose the app, but parents decided whether to pay, and nothing in it spoke to them.",
    topic: "Marketing",
    author: "Member name",
    readingMinutes: 3,
    sections: [
      {
        heading: "The situation",
        body: [
          "A tutoring app is popular with school students. They use the free lessons every week, but very few upgrade. The team is considering a bigger discount.",
        ],
      },
      {
        heading: "What the evidence shows",
        body: [
          "Students like the lessons and return to them. The drop happens at the payment screen, where a student has to ask a parent who has never seen the app and cannot tell whether it is helping.",
        ],
      },
      {
        heading: "Recommendation",
        body: [
          "Send parents a short weekly progress note, and let students share the payment request directly with them. Test both before touching the price.",
        ],
      },
    ],
  },
];
