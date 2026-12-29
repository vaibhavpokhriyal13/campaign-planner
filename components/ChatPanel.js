"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ActionButton from "./ActionButton";
import Icon from "./Icon";
import { request } from "./request";
import { unsaved } from "./unsaved";

const HELLO = {
  from: "planner",
  text: 'Tell me what to do in plain words, for example "Plan a webinar for the Online MBA on Jan 14 with $4,000" or "approve next". I always ask before doing anything.',
};

// The chat API only suggests an action. Nothing happens until the user presses the
// button, which calls the same routes as the rest of the page.
export default function ChatPanel({ plan, change, edits = {} }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([HELLO]);
  const [proposal, setProposal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const end = useRef(null);

  // A proposal describes the plan as it was. If the plan has changed since, it is no longer offered.
  const pending = proposal?.version === plan?.version ? proposal?.action : null;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending, open]);
  const say = (from, words) => setMessages((all) => [...all, { from, text: words }]);

  async function send(event) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    say("you", text);
    setText("");
    setProposal(null);
    setBusy(true);
    try {
      const answer = await request("/api/chat", { method: "POST", body: { message: text, planId: plan?.id } });
      say("planner", answer.text);
      setProposal(answer.action && { action: answer.action, version: plan?.version });
    } catch (error) {
      say("planner", error.message);
    }
    setBusy(false);
  }

  // Chat must not approve or launch the saved text while the screen shows a newer, unsaved one.
  function unsavedNames(action) {
    if (action.type !== "launch" && action.type !== "approveAsset") return [];
    return plan.assets.filter((asset) => edits[asset.id] && (action.type === "launch" || asset.id === action.assetId)).map((asset) => asset.name);
  }

  async function confirm() {
    const action = pending;
    const names = unsavedNames(action);
    if (names.length) return say("planner", `${names.join(", ")} has unsaved edits. Save or discard them first.`);
    if (action.type === "create" && unsaved.any && !window.confirm("You have unsaved edits. Leave and lose them?")) return;
    setProposal(null);
    if (action.type === "create") {
      try {
        const created = await request("/api/plans", { method: "POST", body: action.brief });
        router.push(`/plans/${created.id}`);
      } catch (error) {
        say("planner", [error.message, ...error.issues].join(" "));
      }
      return;
    }
    const steps = {
      approvePlan: () => change("/approve"),
      approveAsset: () => change(`/assets/${action.assetId}/approve`),
      launch: () => change("/launch", { body: { confirm: true } }),
    };
    say("planner", (await steps[action.type]()) ? "Done." : "That was refused. The reason is at the top of the page.");
  }

  if (!open) return <button onClick={() => setOpen(true)}><Icon name="chat" />Plan by chat</button>;

  return (
    <aside className="chat" aria-label="Plan by chat" onKeyDown={(event) => event.key === "Escape" && setOpen(false)}>
      <header><strong>Plan by chat</strong><button className="quiet" aria-label="Close chat" onClick={() => setOpen(false)}><Icon name="close" /></button></header>
      <div className="messages" aria-live="polite">
        {messages.map((message, index) => <p key={index} className={message.from}>{message.text}</p>)}
        {busy && <p className="planner">Thinking…</p>}
        {pending && (
          <div className="confirm">
            <ActionButton className="primary" onClick={confirm}>{pending.label}</ActionButton>
            <button onClick={() => setProposal(null)}>Not now</button>
          </div>
        )}
        <span ref={end} />
      </div>
      <form onSubmit={send}>
        <input aria-label="Message" autoFocus value={text} maxLength={500} onChange={(event) => setText(event.target.value)} placeholder="Type a message" />
        <button>Send</button>
      </form>
    </aside>
  );
}
