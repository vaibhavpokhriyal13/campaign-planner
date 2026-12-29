"use client";
import Brand from "../components/Brand";

// Shown if a page breaks. The plan itself is safe on the server.
export default function ErrorPage({ reset }) {
  return (
    <main className="gate">
      <Brand />
      <h1>This page stopped working</h1>
      <p className="muted">Your saved plans are safe. Try again, or go back to the list.</p>
      <div className="actions">
        <button className="primary" onClick={reset}>Try again</button>
        <a className="button" href="/">See all plans</a>
      </div>
    </main>
  );
}
