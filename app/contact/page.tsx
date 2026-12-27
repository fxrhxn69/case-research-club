import type { Metadata } from "next";
import { getUser } from "@/lib/session";
import { ContactForm } from "@/components/public/enquiry-form";

export const metadata: Metadata = { title: "Contact", description: "Ask Case Research Club about sponsorship, joint events, media, membership or removing content." };

export default async function Contact() {
  const user = await getUser();
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Contact</h1>
        <p className="lead">Choose a topic and the form asks only what we need. You do not need an account.</p>
      </div>
      <ContactForm name={user?.name} email={user?.email} />
    </div>
  );
}
