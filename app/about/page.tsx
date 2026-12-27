import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/components/public/data";
import { EvidencePath } from "@/components/public/evidence-path";
import { Reveal } from "@/components/motion/reveal";
import { paragraphs } from "@/lib/format";
import shared from "@/components/public/public.module.css";
import css from "@/components/public/about.module.css";

export const metadata: Metadata = { title: "About the club", description: "What Case Research Club does, what it values and how it works through a case." };

const values = [
  ["Critical thinking", "Question the brief, the numbers and your own first answer."],
  ["Evidence-based analysis", "Say what the evidence shows, where it came from and what it cannot tell you."],
  ["Collaboration", "Cases are solved in teams. Good ideas survive being argued over."],
  ["Continuous learning", "Every case, won or lost, leaves something the next team can use."],
];

export default async function About() {
  const content = await getContent(["about.history", "about.moderator"]);
  const history = content["about.history"], moderator = content["about.moderator"];
  return (
    <>
      <div className="wrap page" style={{ minHeight: 0, paddingBottom: 0 }}>
        <div className="page-head">
          <h1>About the club</h1>
          <p className="lead">Case Research Club is a student community at Bangladesh University of Professionals for case analysis, research and real-world problem solving.</p>
        </div>
      </div>
      <section className="dark">
        <div className="wrap section">
          <h2>Our mission</h2>
          <p className={css.mission} style={{ marginTop: "1.5rem", color: "#fff" }}>To take people from fragmented data and evidence to a clear insight and actionable solution.</p>
        </div>
      </section>
      <section className="wrap section">
        <h2>From fragments to a solution</h2>
        <p className="lead" style={{ marginTop: "1rem" }}>Work through one small case and watch the same facts turn into a recommendation.</p>
        <EvidencePath />
      </section>
      <section className="wrap section" style={{ paddingTop: 0 }}>
        <h2>What we value</h2>
        <ul className={css.values}>
          {values.map(([title, text]) => <li key={title}><h3>{title}</h3><p className="lead">{text}</p></li>)}
        </ul>
      </section>
      {history && (
        <section className="wrap section split" style={{ paddingTop: 0 }}>
          <h2>Our history</h2>
          <div className={shared.prose}>{paragraphs(history).map((p, i) => <p key={i} style={{ margin: "0 0 1rem" }}>{p}</p>)}</div>
        </section>
      )}
      {moderator && (
        <section className="wrap section split" style={{ paddingTop: 0 }}>
          <h2>Faculty moderator</h2>
          <div className={shared.prose}>{paragraphs(moderator).map((p, i) => <p key={i} style={{ margin: "0 0 1rem" }}>{p}</p>)}</div>
        </section>
      )}
      <Reveal>
        <section className="wrap section" style={{ paddingTop: 0 }}>
          <h2>See the work</h2>
          <p className="lead" style={{ marginTop: "1rem" }}>Read what members have written, meet the people who run the club, or come to an event.</p>
          <div className={css.links}>
            <Link href="/case-studies" className="text-link">Case studies</Link>
            <Link href="/people" className="text-link">People</Link>
            <Link href="/events" className="text-link">Events</Link>
            <Link href="/achievements" className="text-link">Achievements</Link>
          </div>
        </section>
      </Reveal>
    </>
  );
}
