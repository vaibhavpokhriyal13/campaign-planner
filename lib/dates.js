// Dates are kept as plain text ("2027-01-14", "18:00") plus a timezone,
// so an event at 6 PM in New York never shifts because of the server's clock.

export function isInPast({ date, time, timezone }, now = new Date()) {
  // "sv-SE" formats as 2027-01-14 18:00, which can be compared as text.
  const nowThere = now.toLocaleString("sv-SE", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "short",
  });
  return `${date} ${time}` <= nowThere;
}

export function isRealDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

export function shortDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
}

export function shortTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return minutes ? `${hour}:${String(minutes).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}
