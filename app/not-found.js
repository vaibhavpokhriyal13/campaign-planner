import Link from "next/link";
import Brand from "../components/Brand";

export default function NotFound() {
  return (
    <main className="gate">
      <Brand />
      <h1>This page doesn’t exist</h1>
      <p className="muted">The link may be old or mistyped.</p>
      <Link className="button primary" href="/">See all plans</Link>
    </main>
  );
}
