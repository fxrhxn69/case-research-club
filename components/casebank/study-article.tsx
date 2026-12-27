import { paragraphs } from "@/lib/format";

type Study = { title: string; summary: string; insight: string; topic: string; authorName: string; sections: { heading: string; body: string }[]; sample?: boolean };
export const readingMinutes = (sections: { body: string }[]) => Math.max(1, Math.round(sections.reduce((n, x) => n + x.body.split(/\s+/).length, 0) / 200));
/** Used by the public page and the writer's preview, so both always match. */
export function StudyArticle({ study, preview = false }: { study: Study; preview?: boolean }) {
  const Title = preview ? "h2" : "h1";
  const Heading = preview ? "h3" : "h2";
  return (
    <>
      <Title style={preview ? { margin: "0 0 1rem" } : undefined}>{study.title || "Untitled study"}</Title>
      <p className="byline">{[study.authorName, study.topic, `${readingMinutes(study.sections)} min read`].filter(Boolean).join(" · ")}</p>
      {study.sample && <p className="sample">Sample article about a fictional business</p>}
      <p className="lead">{study.summary}</p>
      {study.insight && <aside className="insight"><h2>The insight</h2><p>{study.insight}</p></aside>}
      {study.sections.filter((x) => x.heading || x.body).map((x, i) => (
        <section key={i}>
          <Heading>{x.heading}</Heading>
          {paragraphs(x.body).map((p, j) => <p key={j}>{p}</p>)}
        </section>
      ))}
    </>
  );
}
