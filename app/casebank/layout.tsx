import { Subnav } from "@/components/casebank/subnav";
import { getUser, hasAccess } from "@/lib/session";

export default async function CasebankLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return <>{user && <Subnav member={hasAccess(user, "member")} />}{children}</>;
}
