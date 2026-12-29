import { shortDate } from "../lib/dates.js";

// A sample picture for social ads and the landing page, made only from the brief.
export default function EventImage({ brief }) {
  const [month, day] = shortDate(brief.date).split(" ");
  return (
    <div className="event-image">
      <p><strong>{day}</strong>{month}</p>
      <p>{brief.program}<br />{brief.eventType}</p>
    </div>
  );
}
