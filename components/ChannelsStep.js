"use client";
import { useRef, useState } from "react";
import { CHANNELS } from "../lib/catalog.js";
import { count, dollars } from "../lib/money.js";
import { estimate, mostUseful, totals as addUp } from "../lib/rules/recommend.js";
import ActionButton from "./ActionButton";
import BudgetBar, { Swatch } from "./BudgetBar";
import CountUp from "./CountUp";
import GoalMeter from "./GoalMeter";
import Slider from "./Slider";

export default function ChannelsStep({ plan, change }) {
  const { brief } = plan;
  const [active, setActive] = useState(null); // the channel under the pointer
  const [pending, setPending] = useState({}); // changes on screen that are not saved yet, by channel
  const saving = useRef(null);
  const locked = plan.status !== "planning";

  // A moved slider or a new tick counts at once. The server's answer replaces it a moment later.
  const options = plan.options.map((option) => ({ ...option, ...pending[option.channel] }));
  const totals = addUp(options);

  const preview = (channel, changes) => setPending((all) => ({ ...all, [channel]: changes }));

  async function save(channel, changes) {
    // Letting go of a slider and then clicking elsewhere both ask to save. Once is enough.
    if (!changes || saving.current === changes) return;
    saving.current = changes;
    await change(`/options/${channel}`, { method: "PATCH", body: changes });
    setPending((all) => (all[channel] === changes ? { ...all, [channel]: undefined } : all));
  }

  const shown = locked ? options.filter((option) => option.selected) : options;
  const overBudget = totals.budget > brief.budget;
  const split = (strategy) => change("/split", { body: { strategy } });

  return (
    <>
      <section className="panel forecast">
        <GoalMeter registrations={totals.registrations} goal={brief.goal} />
        <div>
          <h2 className="headline"><CountUp value={totals.budget} format={dollars} /> <span>of {dollars(brief.budget)} budget</span></h2>
          <BudgetBar options={options} budget={brief.budget} active={active} setActive={setActive} />
        </div>
        {!locked && <p className={overBudget ? "problem wide" : "muted wide"}>{advice({ totals, brief, options })}</p>}
      </section>

      <div className="section-head">
        <h2>{locked ? "Approved channels" : "Recommended channels"}</h2>
        {!locked && (
          <div className="actions" role="group" aria-label="Split the budget">
            <span className="muted">Split the budget for</span>
            <ActionButton onClick={() => split("fit")} title="Brings back the original suggestion">Best audience fit</ActionButton>
            <ActionButton onClick={() => split("signups")} title="Fills the cheapest ticked channel up to its limit, then the next">Most sign-ups</ActionButton>
          </div>
        )}
      </div>

      <ul className="channels">
        {shown.map((option) => (
          <Channel
            key={option.channel}
            option={option}
            saved={plan.options.find((item) => item.channel === option.channel)}
            locked={locked}
            planBudget={brief.budget}
            active={active === option.channel}
            setActive={setActive}
            preview={(changes) => preview(option.channel, changes)}
            save={(changes) => save(option.channel, changes)}
            pending={pending[option.channel]}
          />
        ))}
      </ul>

      {!locked && (
        <div className="bottom-bar">
          <p><strong>About {count(totals.registrations)} sign-ups</strong> for {dollars(totals.budget)}. Approving locks the budget and writes the drafts.</p>
          <ActionButton className="primary" busyLabel="Writing drafts…" onClick={() => change("/approve")}>Approve plan</ActionButton>
        </div>
      )}
    </>
  );
}

function advice({ totals, brief, options }) {
  const selected = options.filter((option) => option.selected);
  if (totals.budget > brief.budget) return `This is ${dollars(totals.budget - brief.budget)} over budget, so the plan can’t be approved yet.`;
  if (selected.length && totals.budget < brief.budget && selected.every((option) => option.budget >= mostUseful(option)))
    return "Every ticked channel is at its sign-up limit, so spending the rest would not bring more people.";
  if (totals.registrations < brief.goal) return "The estimate is below the goal. You can still approve, or move budget to cheaper channels.";
  return "Estimates are budget divided by cost per sign-up, up to each channel’s limit. Change any number below.";
}

function Channel({ option, saved, planBudget, locked, active, setActive, preview, save, pending }) {
  const { channel, budget, costPerRegistration, maxRegistrations } = option;
  const { name, color } = CHANNELS[channel];
  // The slider ends where more money stops helping: the channel is full, or it has the whole budget.
  const sliderEnd = Math.ceil(Math.max(Math.min(mostUseful(saved), planBudget), saved.budget) / 10) * 10;

  function tick(selected) {
    const changes = { selected };
    preview(changes);
    save(changes);
  }
  const wasted = budget - mostUseful(option);
  const number = { locked: locked || !option.selected, channel: name };

  return (
    <li className={!option.selected ? "off" : active ? "active" : ""} onMouseEnter={() => option.selected && setActive(channel)} onMouseLeave={() => setActive(null)}>
      <label className="pick">
        {!locked && <input type="checkbox" checked={option.selected} onChange={(event) => tick(event.target.checked)} />}
        <Swatch channel={channel} /><strong>{name}</strong>
      </label>
      <div className="why">
        <p>{option.reason}</p>
        <p className="muted">{option.audience}</p>
        {!locked && option.selected && <Slider label={`${name}: move the budget`} max={sliderEnd} step={10} value={budget} color={color} onSlide={(amount) => preview({ budget: amount })} onDone={() => save(pending)} />}
      </div>
      <NumberField {...number} label="Budget" unit="$" min={0} value={budget} onSave={(value) => save({ budget: value })} />
      <NumberField {...number} label="Cost per sign-up" unit="$" min={1} value={costPerRegistration} onSave={(value) => save({ costPerRegistration: value })} />
      <NumberField {...number} label="Sign-up limit" min={1} value={maxRegistrations} onSave={(value) => save({ maxRegistrations: value })} />
      <div className="estimate">
        <strong><CountUp value={option.selected ? estimate(option) : 0} /></strong>
        <small>sign-ups</small>
      </div>
      {option.selected && wasted >= costPerRegistration && <p className="problem row-note">{dollars(wasted)} of this is past the sign-up limit and brings nobody. Lower the budget or raise the limit.</p>}
    </li>
  );
}

// Saves when you leave the box or press Enter, not on every key press.
function NumberField({ label, unit, channel, value, min, locked, onSave }) {
  const [draft, setDraft] = useState(null);

  async function save() {
    if (draft !== null && draft !== "" && Number(draft) !== value) await onSave(Number(draft));
    setDraft((current) => (current === draft ? null : current)); // keep anything typed while this was saving
  }

  return (
    <label className="number"><small>{label}</small>
      {locked ? (
        <span>{unit ? dollars(value) : count(value)}</span>
      ) : (
        <span className="box">
          {unit && <span aria-hidden="true">{unit}</span>}
          <input
            type="number"
            aria-label={`${channel}: ${label.toLowerCase()}`}
            min={min}
            step="any"
            value={draft ?? value}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={save}
            onWheel={(event) => event.currentTarget.blur()} // scrolling the page must not change the number
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
        </span>
      )}
    </label>
  );
}
