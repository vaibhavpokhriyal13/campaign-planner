import { countCharacters } from "../rules/checks.js";
import { textFieldsFor } from "../catalog.js";
import { shortDate, shortTime } from "../dates.js";
import { TIMEZONES } from "../catalog.js";

const SCHOOL = "Connected University";

// Works offline. Each asset has 3 versions; "Regenerate" moves to the next one.
export const templateGenerator = {
  name: "template",
  async generate({ brief, kind, channel, variant }) {
    const write = kind === "ad" ? ADS[channel] : LANDING;
    const versions = write(factsFrom(brief));
    return fitToLimits(versions[variant % versions.length], textFieldsFor({ kind, channel }));
  },
};

function factsFrom(brief) {
  const zone = TIMEZONES.find((timezone) => timezone.id === brief.timezone).label;
  return {
    title: brief.title,
    program: brief.program,
    event: brief.eventType.toLowerCase(),
    day: shortDate(brief.date),
    when: `${shortDate(brief.date)} at ${shortTime(brief.time)} ${zone}`,
    audience: brief.audience.toLowerCase(),
  };
}

// A field can list several wordings, longest first. The first one that fits is used.
function fitToLimits(copy, fields) {
  const result = {};
  for (const [key, field] of Object.entries(fields)) {
    const wordings = [copy[key]].flat();
    result[key] = wordings.find((text) => countCharacters(text) <= field.max) ?? wordings.at(-1);
  }
  return result;
}

const ADS = {
  google: ({ program, event, day, when }) => [
    {
      headline1: [`${program} ${event}`, program],
      headline2: `Join us ${day}`,
      headline3: SCHOOL,
      description1: [`Meet ${program} faculty and get your questions answered. ${when}.`, `Meet our faculty. ${when}.`],
      description2: "See courses, costs and how to apply. Free to attend. Register today.",
    },
    {
      headline1: [`Explore the ${program}`, program],
      headline2: `Free ${event}, ${day}`,
      headline3: "Ask faculty your questions",
      description1: [`Considering the ${program}? Hear from faculty and students on ${day}.`, `Hear from faculty on ${day}.`],
      description2: "Get clear answers on classes, schedule and tuition. Save your seat.",
    },
    {
      headline1: [`${program}: learn more`, program],
      headline2: "Meet faculty and students",
      headline3: `Save your seat for ${day}`,
      description1: [`Learn what studying the ${program} is really like. ${when}.`, `See what it is really like. ${when}.`],
      description2: "One session covering courses, workload, costs and next steps.",
    },
  ],
  meta: ({ program, event, day, when }) => [
    {
      primaryText: [`Curious about the ${program}? Meet faculty, hear from students and ask anything. ${when}.`, `Meet our faculty and ask anything. ${when}.`],
      headline: [`Join our ${program} ${event}`, `Join us on ${day}`],
      description: `Free, ${day}`,
    },
    {
      primaryText: [`What is a week in the ${program} really like? Ask the people who teach it and study it. ${day}.`, `Ask the people who teach it. ${day}.`],
      headline: [`Your ${program} questions, answered`, "Your questions, answered"],
      description: "Save your free seat",
    },
    {
      primaryText: [`Courses, costs, schedule: get the full picture of the ${program} in one free ${event}. ${day}.`, `Get the full picture in one free ${event}. ${day}.`],
      headline: [`See if the ${program} fits you`, "See if it fits you"],
      description: `Register by ${day}`,
    },
  ],
  linkedin: ({ program, event, day, when }) => [
    {
      introText: [`Thinking about your next step? Meet the ${program} faculty at Connected University. ${when}.`, `Meet our faculty. ${when}.`],
      headline: [`${program} ${event}: meet the faculty`, `Meet the faculty on ${day}`],
    },
    {
      introText: [`How do people fit the ${program} around a full life? Hear it from current students. ${when}.`, `Hear from current students. ${when}.`],
      headline: [`Is the ${program} right for you? Find out ${day}`, `Is it right for you? Find out ${day}`],
    },
    {
      introText: [`Get a clear look at the ${program}: curriculum, workload, tuition and how to apply. ${when}.`, `Curriculum, workload and tuition. ${when}.`],
      headline: [`Free ${event} on the ${program}, ${day}`, `Free ${event}, ${day}`],
    },
  ],
  retargeting: ({ program, event, day, when }) => [
    {
      headline: [`Still considering ${program}?`, "Still thinking it over?"],
      description: [`Bring your questions to our free ${event}. ${when}.`, `Bring your questions. ${when}.`],
    },
    {
      headline: `Your seat is open for ${day}`,
      description: [`You looked at the ${program}. Now meet the people who teach it.`, "Now meet the people who teach it."],
    },
    {
      headline: "Questions about the program?",
      description: [`Ask faculty and students directly on ${when}. Free to attend.`, `Ask us on ${day}. Free to attend.`],
    },
  ],
  email: ({ title, program, event, day, when, audience }) => [
    {
      subject: [`You're invited: ${program} ${event}, ${day}`, `You're invited, ${day}`],
      preheader: "Meet faculty, hear from students and ask your questions.",
      body: `Hi there,\n\nYou asked us about the ${program}, so we would like to invite you to ${title} on ${when}.\n\nYou will hear from faculty and current students, and there will be plenty of time for questions about courses, costs and how to apply.\n\nIt is free, and registering takes a minute.\n\nThe ${SCHOOL} team\nadmissions@connected.example.edu\n\nYou can unsubscribe at any time using the link in this email.`,
    },
    {
      subject: [`Your questions about the ${program}`, "Your questions, answered live"],
      preheader: `Get answers from faculty on ${day}.`,
      body: `Hi there,\n\nChoosing a program is a big decision, and a web page only answers so much.\n\nJoin ${title} on ${when} and ask the people who teach and study in the ${program}.\n\nThis session is planned for ${audience}. It is free to attend.\n\nThe ${SCHOOL} team\nadmissions@connected.example.edu\n\nYou can unsubscribe at any time using the link in this email.`,
    },
    {
      subject: [`${day}: see the ${program} up close`, `Join us on ${day}`],
      preheader: "Courses, schedule, tuition and next steps in one session.",
      body: `Hi there,\n\nIf the ${program} is still on your list, ${title} is a good way to see whether it fits.\n\nWhen: ${when}\nWhat we cover: courses, weekly workload, tuition and how to apply\nCost: free\n\nWe hope to see you there.\n\nThe ${SCHOOL} team\nadmissions@connected.example.edu\n\nYou can unsubscribe at any time using the link in this email.`,
    },
  ],
  organic: ({ title, program, when, audience }) => [
    { post: `${title}\n\nMeet the faculty and students of the ${program} on ${when}. Bring your questions about courses, costs and applying.\n\nFree to attend. Register through the link in our profile.` },
    { post: `What would you ask a ${program} student?\n\nLeave your question below, and join us on ${when} for ${title}. We will answer as many as we can, live.` },
    { post: `Know someone thinking about the ${program}?\n\nShare this with them. ${title} takes place on ${when}, and it is planned for ${audience}. It is free to attend.` },
  ],
};

const DISCLAIMER = "Attending this event does not guarantee admission. All applications are reviewed individually.";

const LANDING = ({ title, program, event, when, audience }) => [
  {
    headline: title,
    subheading: `A free ${event} about the ${program}. ${when}.`,
    body: `Meet the faculty who teach the ${program} and hear from students who are in it now.\n\nWe will cover:\n- What you study, and how classes run\n- The weekly workload\n- Tuition, aid and deadlines\n- How to apply\n\nThere is time for your questions at the end.`,
    button: "Save my seat",
    disclaimer: DISCLAIMER,
  },
  {
    headline: [`Get to know the ${program}`],
    subheading: [`${title}. ${when}.`],
    body: `This ${event} is planned for ${audience} who want a clear picture before applying.\n\nYou will leave knowing:\n- What a normal week looks like\n- What the program costs, and what aid exists\n- What our admissions team looks for\n\nBring your questions. Faculty and students will be there to answer them.`,
    button: "Register for free",
    disclaimer: DISCLAIMER,
  },
  {
    headline: [`Is the ${program} right for you?`],
    subheading: [`Find out at ${title}. ${when}.`],
    body: `A web page can only tell you so much, so come and ask.\n\nOn the agenda:\n- A short introduction from faculty\n- Students on what surprised them\n- Costs, deadlines and applying\n- Open questions\n\nIt is free, and you do not need to have applied.`,
    button: "Join the event",
    disclaimer: DISCLAIMER,
  },
];
