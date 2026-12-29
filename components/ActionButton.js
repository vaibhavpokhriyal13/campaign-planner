"use client";
import { useRef, useState } from "react";

// A button whose work takes a moment. A second click does nothing until the first one is finished.
export default function ActionButton({ onClick, busyLabel, children, ...rest }) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await onClick();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return <button type="button" {...rest} aria-busy={busy} onClick={run}>{busy && busyLabel ? busyLabel : children}</button>;
}
