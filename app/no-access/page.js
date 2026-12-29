import { redirect } from "next/navigation";
import Brand from "../../components/Brand";
import SignOut from "../../components/SignOut";
import { pageUser } from "../../lib/page-user.js";

export default async function NoAccessPage() {
  const user = await pageUser();
  if (!user) redirect("/login");
  if (user.role === "marketing") redirect("/");
  return (
    <main className="gate">
      <Brand />
      <h1>You can’t use the planner</h1>
      <p className="muted">You are signed in as {user.name}. Campaign planning is for the Marketing team. Admissions advisors don’t have access, here or through the API.</p>
      <SignOut className="primary" label="Sign in as someone else" />
    </main>
  );
}
