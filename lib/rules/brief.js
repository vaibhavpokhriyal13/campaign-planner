import { AUDIENCES, EVENT_TYPES, PROGRAMS, TIMEZONES } from "../catalog.js";
import { isInPast, isRealDate } from "../dates.js";
import { AppError } from "../errors.js";

// Turns whatever the client sent into a clean brief, or throws a 400 listing every problem.
export function parseBrief(input, now = new Date()) {
  const text = (value) => (typeof value === "string" ? value.trim() : "");
  const brief = {
    eventType: text(input?.eventType),
    program: text(input?.program),
    title: text(input?.title),
    date: text(input?.date),
    time: text(input?.time),
    timezone: text(input?.timezone),
    audience: text(input?.audience),
    goal: Number(input?.goal),
    budget: Number(input?.budget),
  };

  const issues = [];
  if (!EVENT_TYPES.includes(brief.eventType)) issues.push("Choose an event type.");
  if (!PROGRAMS.includes(brief.program)) issues.push("Choose a program.");
  if (!AUDIENCES.includes(brief.audience)) issues.push("Choose an audience.");
  if (brief.title.length < 5 || brief.title.length > 80) issues.push("Title must be 5 to 80 characters.");
  if (!Number.isInteger(brief.goal) || brief.goal < 1 || brief.goal > 100000)
    issues.push("Registration goal must be a whole number from 1 to 100,000.");
  if (!Number.isInteger(brief.budget) || brief.budget < 100 || brief.budget > 1000000)
    issues.push("Budget must be whole dollars from $100 to $1,000,000.");

  const knownZone = TIMEZONES.some((zone) => zone.id === brief.timezone);
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(brief.time);
  if (!knownZone || !validTime || !isRealDate(brief.date)) issues.push("Enter a valid date, time and timezone.");
  else if (isInPast(brief, now)) issues.push("The event must be in the future.");

  if (issues.length) throw new AppError(400, "The brief needs a few fixes.", issues);
  return brief;
}
