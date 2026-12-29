import { count } from "../lib/money.js";
import CountUp from "./CountUp";

export default function GoalMeter({ registrations, goal }) {
  const scale = Math.max(registrations, goal);
  const difference = registrations - goal;
  return (
    <div>
      <h2 className="headline">About <CountUp value={registrations} /> sign-ups <span>for a goal of {count(goal)}</span></h2>
      <div className="meter" role="meter" aria-label="Estimated sign-ups against the goal" aria-valuemin={0} aria-valuemax={scale} aria-valuenow={registrations}>
        <span className={difference < 0 ? "short" : ""} style={{ width: `${(registrations / scale) * 100}%` }} />
        <i style={{ left: `${(goal / scale) * 100}%` }} />
      </div>
      <p className="muted">{difference < 0 ? `${count(-difference)} short of the goal` : difference === 0 ? "Exactly on goal" : `${count(difference)} above the goal`}. The dark line marks the goal.</p>
    </div>
  );
}
