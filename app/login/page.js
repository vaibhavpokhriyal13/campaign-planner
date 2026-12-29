import { redirect } from "next/navigation";
import Brand from "../../components/Brand";
import SignIn from "../../components/SignIn";
import TryIt from "../../components/TryIt";
import { USERS } from "../../lib/auth.js";
import { pageUser } from "../../lib/page-user.js";

export default async function LoginPage() {
  if (await pageUser()) redirect("/");
  return (
    <main className="welcome">
      <div className="gate">
        <Brand />
        <h1>From event brief to approved campaign</h1>
        <p className="muted">Pick a demo user to sign in. No password needed, and Connected University is fictional.</p>
        <SignIn users={USERS} />
      </div>
      <TryIt />
    </main>
  );
}
