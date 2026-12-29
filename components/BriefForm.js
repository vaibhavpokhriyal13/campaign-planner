"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AUDIENCES, EVENT_TYPES, PROGRAMS, TIMEZONES } from "../lib/catalog.js";
import ErrorBox from "./ErrorBox";
import LiveForecast from "./LiveForecast";
import { request } from "./request";

// Makes a new plan, or edits a brief when `brief` and `onSave` are given.
export default function BriefForm({ brief = {}, onSave, onCancel }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState({ goal: 100, budget: 4000 }); // for the live forecast

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      if (onSave) {
        await onSave(input);
        return setBusy(false);
      }
      const plan = await request("/api/plans", { method: "POST", body: input });
      router.push(`/plans/${plan.id}`);
    } catch (problem) {
      setError(problem);
      setBusy(false);
    }
  }

  const form = (
    <form className="panel brief" onSubmit={submit} onChange={(event) => setTyped(Object.fromEntries(new FormData(event.currentTarget)))}>
      {onSave && (
        <div className="wide">
          <h2>Edit brief</h2>
          <p className="muted">Changing the program, audience or budget makes new recommendations and replaces your channel changes.</p>
        </div>
      )}
      <label className="wide">Event title<input name="title" required minLength={5} maxLength={80} defaultValue={brief.title} placeholder="Online MBA: meet the faculty" /></label>
      <Choice label="Event type" name="eventType" value={brief.eventType} options={EVENT_TYPES} />
      <Choice label="Program" name="program" value={brief.program} options={PROGRAMS} />
      <Choice label="Audience" name="audience" value={brief.audience} options={AUDIENCES} />
      <label>Date<input name="date" type="date" defaultValue={brief.date} required /></label>
      <label>Time<input name="time" type="time" defaultValue={brief.time ?? "18:00"} required /></label>
      <label>Time zone
        <select name="timezone" defaultValue={brief.timezone}>{TIMEZONES.map((zone) => <option key={zone.id} value={zone.id}>{zone.label}</option>)}</select>
      </label>
      <label>Registration goal<input name="goal" type="number" min={1} step={1} defaultValue={brief.goal ?? 100} required /></label>
      <label>Paid budget ($)<input name="budget" type="number" min={100} step={1} defaultValue={brief.budget ?? 4000} required /></label>
      <div className="wide"><ErrorBox error={error} /></div>
      <div className="wide actions">
        <button className="primary" aria-busy={busy}>{busy ? "Working…" : onSave ? "Save brief" : "Get recommendations"}</button>
        {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
  // An edited brief may keep the user's own budgets, so a fresh forecast would be wrong there.
  if (onSave) return form;

  return (
    <div className="new-plan">
      {form}
      <aside className="panel" aria-label="Forecast">
        <p className="muted">Your plan so far</p>
        <LiveForecast audience={typed.audience} budget={typed.budget} goal={typed.goal} />
        <p className="muted">You can change every number on the next screen.</p>
      </aside>
    </div>
  );
}

function Choice({ label, name, value, options }) {
  return (
    <label>{label}
      <select name={name} defaultValue={value}>{options.map((option) => <option key={option}>{option}</option>)}</select>
    </label>
  );
}
