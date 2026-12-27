import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { getDb, partner } from "@/db";
import { safeUrl } from "@/lib/format";
import { getUser } from "@/lib/session";
import { PartnerForm } from "@/components/public/enquiry-form";
import shared from "@/components/public/public.module.css";
import css from "@/components/public/contact.module.css";

export const metadata: Metadata = { title: "Partner with us", description: "Support a competition, a session or the casebank at Case Research Club." };

export default async function Partners() {
  const [user, partners] = await Promise.all([getUser(), getDb().then((db) => db.select().from(partner).orderBy(asc(partner.name)))]);
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Partner with us</h1>
        <div>
          <p className="lead">Work with students who practise turning evidence into recommendations.</p>
          <a href="#enquire" className="button">Send an enquiry</a>
        </div>
      </div>
      <section aria-label="Support and enquiry"><PartnerForm name={user?.name} email={user?.email} /></section>
      <section className="section" style={{ paddingBottom: 0 }}>
        <h2>Our partners</h2>
        {partners.length ? (
          <ul className={css.partners}>
            {partners.map((p) => {
              const url = safeUrl(p.url), logo = safeUrl(p.logoUrl);
              return (
                <li key={p.id}>
                  {logo && <img src={logo} alt="" loading="lazy" />}
                  <h3>{p.name}</h3>
                  {p.description && <p>{p.description}</p>}
                  {p.sample && <p><span className={shared.tag}>Sample</span></p>}
                  {url && <a href={url} className="text-link" target="_blank" rel="noopener noreferrer">Visit website<span className={shared.quiet}> of {p.name}, opens in a new tab</span></a>}
                </li>
              );
            })}
          </ul>
        ) : <p className={shared.empty}>No partners are listed yet. Organisations appear here once they have agreed to work with the club.</p>}
      </section>
    </div>
  );
}
