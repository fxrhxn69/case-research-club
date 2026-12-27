import Link from "next/link";
import c from "@/components/account/account.module.css";
import { ProfileForm } from "@/components/account/profile-form";
import { hasAccess, requirePage } from "@/lib/session";

export const metadata = { title: "Profile" };
export default async function ProfilePage() {
  const u = await requirePage("registered", "/dashboard/profile");
  const listed = hasAccess(u, "member");
  return (
    <>
      <div className={c.topRow}>
        <div><h1>Profile</h1><p>You log in with {u.email}. Only you and the club admins can see it.</p></div>
        {listed && u.directoryVisible && u.slug && <Link className="text-link" href={`/people/${u.slug}`}>See your public profile</Link>}
      </div>
      <ProfileForm listed={listed} profile={{ name: u.name, department: u.department ?? "", batch: u.batch ?? "", bio: u.bio ?? "", skills: u.skills.join(", "), linkedin: u.linkedin ?? "", directoryVisible: u.directoryVisible }} />
    </>
  );
}
