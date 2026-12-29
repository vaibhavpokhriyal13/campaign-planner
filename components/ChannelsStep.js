"use client";
import { useRef, useState } from "react";
import { CHANNELS } from "../lib/catalog.js";
import { estimate, mostUseful, totals as addUp } from "../lib/rules/recommend.js";
import ActionButton from "./ActionButton";
import BudgetBar, { Swatch } from "./BudgetBar";
import CountUp from "./CountUp";
import GoalMeter from "./GoalMeter";
import Slider from "./Slider";
import { dollars } from "../lib/money.js";

export default function ChannelsStep({ plan, change }) {
  const { brief } = plan;
  const [active, setActive] = useState(null); // the channel under the pointer
  const [slid, setSlid] = useState(null); // { channel, budget } while a slider moves, before it is saved
  const locked = plan.status !== "planning";

  // While a slider moves, everything on this screen is worked out from the new amount.
  const options = plan.options.map((option) => (option.channel === slid?.channel ? { ...option, budget: slid.budget } : option));
  const totals = addUp(options);

  // Letting go and then clicking elsewhere both end a slide, so remember what is already being saved.
  const saving = useRef(null);
  async function saveSlide() {
    if (!slid || saving.current === slid) return;
    saving.current = slid;
    await change(`/options/${slid.channel}`, { method: "PATCH", body: { budget: slid.budget } });
    setSlid((current) => (current === slid ? null : current));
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
            change={change}
            active={active === option.channel}
            setActive={setActive}
            onSlide={(budget) => setSlid({ channel: option.channel, budget })}
            onSlideDone={saveSlide}
          />
        ))}
      </ul>

      {!locked && (
        <div className="bottom-bar">
          <p><strong>About {totals.registrations} sign-ups</strong> for {dollars(totals.budget)}. Approving locks the budget and writes the drafts.</p>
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

function Channel({ option, saved, locked, change, active, setActive, onSlide, onSlideDone }) {
  const { channel, budget, costPerRegistration, maxRegistrations } = option;
  const { name, color } = CHANNELS[channel];
  // The slider ends where the channel is full, unless more was already typed in.
  const sliderEnd = Math.ceil(Math.max(mostUseful(saved), saved.budget) / 10) * 10;
  const save = (body) => change(`/options/${channel}`, { method: "PATCH", body });
  const wasted = budget - mostUseful(option);
  const number = { locked: locked || !option.selected, channel: name };

  return (
    <li className={!option.selected ? "off" : active ? "active" : ""} onMouseEnter={() => option.selected && setActive(channel)} onMouseLeave={() => setActive(null)}>
      <label className="pick">
        {!locked && <input type="checkbox" checked={option.selected} onChange={(event) => save({ selected: event.target.checked })} />}
        <Swatch channel={channel} /><strong>{name}</strong>
      </label>
      <div className="why">
        <p>{option.reason}</p>
        <p className="muted">{option.audience}</p>
        {!locked && option.selected && <Slider label={`${name}: move the budget`} max={sliderEnd} step={10} value={budget} color={color} onSlide={onSlide} onDone={onSlideDone} />}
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
        <span>{unit}{value.toLocaleString("en-US")}</span>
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
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
        </span>
      )}
    </label>
  );
}
