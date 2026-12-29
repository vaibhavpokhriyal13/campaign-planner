import { AUDIENCES } from "../lib/catalog.js";
import { dollars } from "../lib/money.js";
import { recommend, totals } from "../lib/rules/recommend.js";
import BudgetBar from "./BudgetBar";
import CountUp from "./CountUp";
import GoalMeter from "./GoalMeter";

// What the planner would suggest, worked out in the browser while the user is still choosing.
// It calls the same recommend() as the server, so the finished plan shows the same numbers.
export default function LiveForecast({ audience = AUDIENCES[0], budget, goal }) {
  const amount = Number(budget);
  const target = Number(goal);
  if (!(amount >= 100 && amount <= 1000000 && target >= 1)) return <p className="muted">Enter a goal and a budget of at least $100 to see the forecast.</p>;

  const options = recommend({ audience, budget: Math.floor(amount) });
  const { budget: spent, registrations } = totals(options);
  return (
    <div className="live-forecast">
      <GoalMeter registrations={registrations} goal={target} />
      <div>
        <h2 className="headline"><CountUp value={spent} format={dollars} /> <span>across {options.length} channels</span></h2>
        <BudgetBar options={options} budget={amount} />
      </div>
    </div>
  );
}
