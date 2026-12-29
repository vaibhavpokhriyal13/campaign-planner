"use client";
import { useCallback, useState } from "react";
import { SENIOR } from "../lib/catalog.js";
import ActionButton from "./ActionButton";
import Icon from "./Icon";
import Toast from "./Toast";

// Simulated: the plan records that it was sent, but no message leaves the app.
export default function SendToSenior({ change }) {
  const [sent, setSent] = useState(false);
  const hideToast = useCallback(() => setSent(false), []);

  return (
    <>
      <ActionButton onClick={async () => setSent(await change("/send"))}><Icon name="send" />Send to senior</ActionButton>
      {sent && (
        <Toast title={`Sent to ${SENIOR.name}, ${SENIOR.title}`} onClose={hideToast}>
          This is a demo, so no real message was sent. In the real product, {SENIOR.name} would be notified now.
        </Toast>
      )}
    </>
  );
}
