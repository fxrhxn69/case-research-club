import { Tabs } from "./ui";
export const MemberTabs = ({ current, children }: { current: "applications" | "people" | "committee"; children?: React.ReactNode }) => (
  <Tabs label="Members" items={[
    { href: "/admin/members", label: "Applications", current: current === "applications" },
    { href: "/admin/members/people", label: "Accounts and roles", current: current === "people" },
    { href: "/admin/members/committee", label: "Committee", current: current === "committee" },
  ]}>{children}</Tabs>
);
