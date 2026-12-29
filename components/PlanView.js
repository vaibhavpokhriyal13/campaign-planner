"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { TIMEZONES } from "../lib/catalog.js";
import { shortDate, shortTime } from "../lib/dates.js";
import { count, dollars } from "../lib/money.js";
import ActionButton from "./ActionButton";
import AuditLog from "./AuditLog";
import BriefForm from "./BriefForm";
import ChannelsStep from "./ChannelsStep";
import ChatPanel from "./ChatPanel";
import Confetti from "./Confetti";
import DraftsStep from "./DraftsStep";
import ErrorBox from "./ErrorBox";
import Icon from "./Icon";
import LaunchStep from "./LaunchStep";
import { request } from "./request";
import SendToSenior from "./SendToSenior";
import StatusTag from "./StatusTag";
import { askBeforeLeaving, unsaved } from "./unsaved";

// The step that needs the user's attention, for each status.
const STEP_FOR = { planning: "channels", drafting: "drafts", paused: "drafts", launched: "launch" };

export default function PlanView({ id }) {
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(null);
  const [chosenDraft, chooseDraft] = useState(null);
  const [edits, setEdits] = useState({}); // unsaved draft text, by asset id
  const [editingBrief, setEditingBrief] = useState(false);
  const [justLaunched, setJustLaunched] = useState(false);
  const endCelebration = useCallback(() => setJustLaunched(false), []);

  const latest = useRef(null); // the newest plan, readable while a change is still running
  const running = useRef(null); // the change being saved right now, if any

  const show = useCallback((next) => {
    // When the plan moves on, the screen moves with it.
    if (next.status !== latest.current?.status) {
      setStep(STEP_FOR[next.status]);
      window.scrollTo({ top: 0 });
    }
    // Celebrate a launch made here, not a live plan that is only being opened.
    if (next.status === "launched" && latest.current && latest.current.status !== "launched") setJustLaunched(true);
    latest.current = next;
    setPlan(next);
    setError(null);
  }, []);
  const load = useCallback(() => request(`/api/plans/${id}`).then(show, setError), [id, show]);
  useEffect(() => void load(), [load]);

  const hasEdits = Object.keys(edits).length > 0;
  useEffect(() => {
    unsaved.any = hasEdits;
    const warn = (event) => event.preventDefault();
    if (hasEdits) window.addEventListener("beforeunload", warn);
    return () => {
      unsaved.any = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [hasEdits]);

  const setEdit = (assetId, content) =>
    setEdits(({ [assetId]: _, ...others }) => (content ? { ...others, [assetId]: content } : others));

  // Every change goes through here, one at a time. Typing a budget and clicking "Approve plan"
  // straight away must save the budget first, and must not approve if that save fails.
  // Returns true if the change was accepted.
  async function change(path, options) {
    const previous = running.current;
    const current = (async () => (previous && !(await previous) ? false : send(path, options)))();
    running.current = current;
    const accepted = await current;
    if (running.current === current) running.current = null;
    return accepted;
  }

  // The version tells the server which plan we are looking at.
  async function send(path, { method = "POST", body = {} } = {}) {
    try {
      show(await request(`/api/plans/${id}${path}`, { method, body: { ...body, version: latest.current.version } }));
      return true;
    } catch (problem) {
      setError(problem);
      return false;
    }
  }

  async function saveBrief(brief) {
    if (await change("", { method: "PATCH", body: { brief } })) setEditingBrief(false);
  }

  function review(assetId) {
    chooseDraft(assetId);
    setStep("drafts");
    window.scrollTo({ top: 0 });
  }

  if (!plan)
    return error ? (
      <ErrorBox error={error}><Link className="button" href="/">See all plans</Link></ErrorBox>
    ) : (
      <div className="skeleton" role="status" aria-label="Loading plan" />
    );

  const { brief, status } = plan;
  const approved = plan.assets.filter((asset) => asset.status === "approved").length;
  const zone = TIMEZONES.find((item) => item.id === brief.timezone).label;
  const steps = [
    { id: "channels", label: "Channels" },
    { id: "drafts", label: "Drafts", note: plan.assets.length ? `${approved} of ${plan.assets.length}` : null, locked: status === "planning" },
    { id: "launch", label: status === "launched" ? "Live" : "Launch", locked: status === "planning" },
    { id: "activity", label: "Activity", note: plan.audit.length },
  ];

  return (
    <>
      {justLaunched && <Confetti onDone={endCelebration} />}
      <header className="page-head">
        <div>
          <Link className="back" href="/" onNavigate={askBeforeLeaving}>All plans</Link>
          <h1>{brief.title} <StatusTag status={status} /></h1>
        </div>
        <div className="actions">
          {status === "planning" && !editingBrief && <button onClick={() => setEditingBrief(true)}><Icon name="edit" />Edit brief</button>}
          {status !== "launched" && <SendToSenior change={change} />}
          <ChatPanel plan={plan} change={change} edits={edits} />
        </div>
      </header>

      {editingBrief && status === "planning" ? (
        <>
          <Problem error={error} load={load} dismiss={() => setError(null)} />
          <BriefForm brief={brief} onSave={saveBrief} onCancel={() => setEditingBrief(false)} />
        </>
      ) : (
        <>
          <dl className="facts">
            <Fact name="Event">{brief.eventType}, {brief.program}</Fact>
            <Fact name="When">{shortDate(brief.date)}, {shortTime(brief.time)} {zone}</Fact>
            <Fact name="Audience">{brief.audience}</Fact>
            <Fact name="Goal">{count(brief.goal)} registrations</Fact>
            <Fact name="Budget">{dollars(brief.budget)}</Fact>
            {plan.sentToSenior && <Fact name="Sent to (demo)">{plan.sentToSenior.name}</Fact>}
          </dl>

          <nav className="steps" aria-label="Plan steps">
            {steps.map((item) => (
              <button key={item.id} aria-current={item.id === step ? "step" : undefined} disabled={item.locked} title={item.locked ? "Approve the plan first" : undefined} onClick={() => setStep(item.id)}>
                {item.label}{item.note !== null && item.note !== undefined && <span>{item.note}</span>}
              </button>
            ))}
          </nav>

          <Problem error={error} load={load} dismiss={() => setError(null)} />

          {step === "channels" && <ChannelsStep plan={plan} change={change} />}
          {step === "drafts" && <DraftsStep plan={plan} change={change} edits={edits} setEdit={setEdit} chosen={chosenDraft} choose={chooseDraft} goToLaunch={() => setStep("launch")} />}
          {step === "launch" && <LaunchStep plan={plan} change={change} edits={edits} review={review} justLaunched={justLaunched} />}
          {step === "activity" && <AuditLog entries={plan.audit} />}
        </>
      )}
    </>
  );
}

const Fact = ({ name, children }) => <div><dt>{name}</dt><dd>{children}</dd></div>;

// 409 means the plan changed somewhere else, so the fix is to load it again.
function Problem({ error, load, dismiss }) {
  if (!error) return null;
  return (
    <div className="notice">
      <ErrorBox error={error}>
        {error.status === 409 ? <ActionButton onClick={load}>Reload plan</ActionButton> : <button onClick={dismiss}>Dismiss</button>}
      </ErrorBox>
    </div>
  );
}
