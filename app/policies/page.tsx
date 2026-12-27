import type { Metadata } from "next";
import Link from "next/link";
import css from "@/components/public/policies.module.css";

export const metadata: Metadata = { title: "Privacy and content policy", description: "How Case Research Club handles personal data, case permissions, AI and removal requests." };

// Describes what db/schema.ts stores and what the app does. Update this page when either changes.
export default function Policies() {
  return (
    <div className="wrap page">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>Privacy and content</h1>
        <p className="lead">What this website stores, who sees it, how we treat other people&rsquo;s cases and how to have something removed.</p>
      </div>
      <p className="notice bad" style={{ marginTop: "2rem" }}><strong>Draft for the club to review.</strong> This describes how the website works today. The club has not approved it as a final policy, and it is not legal advice.</p>
      <div className={css.layout}>
        <nav className={css.toc} aria-label="On this page">
          <a href="#privacy">Personal data</a><a href="#cases">Case ownership</a><a href="#ai">Use of AI</a><a href="#takedowns">Removing content</a>
        </nav>
        <div className={css.body}>
          <section id="privacy">
            <h2>Personal data</h2>
            <h3>If you have an account</h3>
            <ul>
              <li>We store your name, email address and a scrambled (hashed) password. We cannot read your password.</li>
              <li>Each login stores a session with your IP address and browser details. A cookie keeps you logged in.</li>
              <li>To stop abuse, forms and logins are rate limited. The forms keep a scrambled code made from your IP address and email, not the address itself.</li>
              <li>You can add a department, batch, biography, skills, photo and LinkedIn link to your profile.</li>
              <li>We store the cases, competitions and resources you save.</li>
            </ul>
            <h3>The member directory</h3>
            <p>Your directory listing is off until you turn it on in <Link href="/dashboard/profile">your profile</Link>. When it is on, anyone can see your name, photo, department, batch, biography, skills, LinkedIn link and whether you are a member or alumni. We never show your email address or student ID there.</p>
            <h3>If you apply for membership</h3>
            <p>We store your student ID, department, batch and reason for joining, with the decision, any note and who reviewed it. Executives use this to check applications.</p>
            <h3>If you register for an event</h3>
            <p>We store your name, email address, phone number and institution, and your teammates&rsquo; names and email addresses. If you are logged in, the registration is linked to your account. Please ask your teammates before you enter their details.</p>
            <h3>If you contact us</h3>
            <p>We store your name, email address, organisation if you give one, and your message.</p>
            <h3>Names we publish</h3>
            <p>Committee profiles, competition results, event results and published case studies show names publicly. To correct or remove yours, use the <Link href="/contact?topic=takedown">removal form</Link>.</p>
            <h3>Who sees it</h3>
            <p>Club executives with an admin account can see registrations, applications and messages. The website runs on Vercel, and its data is kept in a Neon Postgres database. Emails are sent through Resend. These companies process data for us in order to run the site.</p>
            <h3>How long we keep it</h3>
            <p>The website does not delete records automatically, and the club still has to decide how long to keep them. To see, correct or delete your data, <Link href="/contact">contact us</Link>. An executive handles each request by hand.</p>
          </section>
          <section id="cases">
            <h2>Case ownership and permissions</h2>
            <p>Many cases in the casebank were written by the organisers of case competitions, not by the club. Rights to a case stay with whoever holds them. Being listed here does not give you permission to republish it.</p>
            <p>Every casebank entry has a permission status, which an executive sets:</p>
            <ul>
              <li><strong>Cleared:</strong> the club has the right to share it. Members can open the full case.</li>
              <li><strong>Unclear:</strong> we show a summary and, if we have one, a link to the source. The full text stays closed, even to members.</li>
              <li><strong>Denied:</strong> the full text stays closed.</li>
            </ul>
            <p style={{ marginTop: "1rem" }}>If you contribute a case or deck, only submit work you wrote or have permission to share, and say where it came from.</p>
            <h3>Case studies by members</h3>
            <p>Drafts and review notes are private to the author and the executives who review them. After an executive approves a case study, it is public and shows the author&rsquo;s name.</p>
          </section>
          <section id="ai">
            <h2>Use of AI</h2>
            <p>Members can ask the casebank a question or get feedback on a practice answer. Both use Google&rsquo;s Gemini API.</p>
            <h3>What is sent to Google</h3>
            <ul>
              <li>The question you ask</li>
              <li>The practice answer you write, and any deck you upload</li>
              <li>The club material used to answer you</li>
            </ul>
            <p className="notice bad" style={{ marginTop: "1.5rem" }}><strong>Do not submit confidential material.</strong> On the unpaid tier of the Gemini API, Google may use submitted content to improve its products. People at Google may review it. Google&rsquo;s terms require users of its API to be 18 or older.</p>
            <h3>What we keep</h3>
            <p>We store your questions, the answers and their sources, your practice answers and feedback, and how much you have used the tools. We use the counts to apply a monthly allowance.</p>
            <h3>How far to trust it</h3>
            <p>AI answers can be wrong. Check them against the sources they link to. Feedback on practice answers is for learning. It is not a grade and does not affect your membership. If you use AI in a competition, follow the organiser&rsquo;s rules.</p>
          </section>
          <section id="takedowns">
            <h2>Removing content</h2>
            <p>If something here belongs to you, names you or should not be public, ask us to remove it. You do not need an account.</p>
            <ul>
              <li>Give the address of the page and your connection to it.</li>
              <li>Say what should be removed and why.</li>
              <li>An executive reads the request and replies by email. Nothing is removed automatically.</li>
            </ul>
            <p style={{ marginTop: "1.5rem" }}><Link href="/contact?topic=takedown" className="button">Ask us to remove something</Link></p>
          </section>
        </div>
      </div>
    </div>
  );
}
