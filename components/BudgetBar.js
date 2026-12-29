import { CHANNELS } from "../lib/catalog.js";
import { dollars } from "../lib/money.js";

const ORDER = Object.keys(CHANNELS);

// How the budget is split. Each channel keeps its own colour everywhere in the app, and the
// segments keep one order, chosen so that neighbouring colours are easy to tell apart.
// `active` is the channel being pointed at: the others fade. `compact` hides the names.
export default function BudgetBar({ options, budget, active, setActive = () => {}, compact }) {
  const running = options
    .filter((option) => option.selected && option.budget > 0)
    .sort((a, b) => ORDER.indexOf(a.channel) - ORDER.indexOf(b.channel));
  const spent = running.reduce((sum, option) => sum + option.budget, 0);
  const width = (amount) => `${(amount / Math.max(budget, spent)) * 100}%`;
  const look = (channel) => ({
    className: active && active !== channel ? "faded" : "",
    onMouseEnter: () => setActive(channel),
    onMouseLeave: () => setActive(null),
  });

  return (
    <div className={compact ? "budget compact" : "budget"}>
      <div className="budget-bar" aria-hidden="true">
        {running.map(({ channel, budget: amount }) => (
          <span key={channel} {...look(channel)} title={`${CHANNELS[channel].name}: ${dollars(amount)}`} style={{ width: width(amount), background: CHANNELS[channel].color }} />
        ))}
      </div>
      {!compact && (
        <ul>
          {running.map(({ channel, budget: amount }) => (
            <li key={channel} {...look(channel)}><Swatch channel={channel} />{CHANNELS[channel].name} <strong>{dollars(amount)}</strong></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Swatch({ channel }) {
  return <i className="swatch" style={{ background: CHANNELS[channel].color }} aria-hidden="true" />;
}
