"use client";
import { useState } from "react";
import { AUDIENCES } from "../lib/catalog.js";
import { dollars } from "../lib/money.js";
import LiveForecast from "./LiveForecast";
import Slider from "./Slider";

// A small working piece of the planner on the sign-in page.
export default function TryIt() {
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [budget, setBudget] = useState(4000);

  return (
    <section className="try-it" aria-labelledby="try-title">
      <h2 id="try-title">Move the budget. Watch the plan change.</h2>
      <div className="try-card">
        <label className="try-budget">Budget <output>{dollars(budget)}</output>
          <Slider label="Budget" min={500} max={13000} step={100} value={budget} onSlide={setBudget} />
        </label>
        <div className="chips" role="group" aria-label="Audience">
          {AUDIENCES.map((name) => <button key={name} aria-pressed={name === audience} onClick={() => setAudience(name)}>{name}</button>)}
        </div>
        <LiveForecast audience={audience} budget={budget} goal={100} />
      </div>
    </section>
  );
}
