import { redirect } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import { pageUser } from "../../lib/page-user.js";

// Every planner page sits inside this layout. The API checks the role again by itself.
export default async function PlannerLayout({ children }) {
  const user = await pageUser();
  if (!user) redirect("/login");
  if (user.role !== "marketing") redirect("/no-access");

  return (
    <div className="shell">
      <Sidebar name={user.name} />
      <main>{children}</main>
    </div>
  );
}
