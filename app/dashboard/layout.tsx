import type { Metadata } from "next";
import c from "@/components/account/account.module.css";
import { AccountNav } from "@/components/account/nav";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | CRC" }, robots: { index: false, follow: false } };
const access = { registered: "Registered account", member: "Club member", alumni: "Alumni", admin: "Admin" };
// Every page below also calls requirePage itself: a layout does not run again on each navigation.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePage("registered", "/dashboard");
  return (
    <div className={`wrap ${c.dash}`}>
      <div className={c.top}>
        <p>{user.name}, {access[user.role]}</p>
        <AccountNav />
      </div>
      {children}
    </div>
  );
}
