"use client";
import { useState } from "react";
import ActionButton from "./ActionButton";
import ErrorBox from "./ErrorBox";
import { request } from "./request";

export default function SignIn({ users }) {
  const [error, setError] = useState(null);

  async function signIn(email) {
    try {
      await request("/api/login", { method: "POST", body: { email } });
      window.location.href = "/";
    } catch (problem) {
      setError(problem);
    }
  }

  return (
    <div className="people">
      <ErrorBox error={error} />
      {users.map((user) => (
        <ActionButton key={user.email} onClick={() => signIn(user.email)}>
          <strong>{user.name}</strong>
          <span>{user.role === "marketing" ? "Marketing. Full access." : "Admissions advisor. No access to the planner."}</span>
        </ActionButton>
      ))}
    </div>
  );
}
