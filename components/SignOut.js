"use client";
import { useState } from "react";
import ActionButton from "./ActionButton";
import { request } from "./request";
import { unsaved } from "./unsaved";

export default function SignOut({ label = "Sign out", className }) {
  const [failed, setFailed] = useState(false);

  async function signOut() {
    if (unsaved.any && !window.confirm("You have unsaved edits. Sign out and lose them?")) return;
    try {
      await request("/api/logout", { method: "POST" });
      unsaved.any = false;
      window.location.href = "/login";
    } catch {
      setFailed(true);
    }
  }
  return <ActionButton className={className} onClick={signOut}>{failed ? "Not signed out. Try again" : label}</ActionButton>;
}
