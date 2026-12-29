// Everything the planner "knows" about programs, audiences and channels.
// Changing a cost, a limit or a reason means changing this file only.

export const EVENT_TYPES = ["Webinar", "Open house", "Campus tour", "Info session"];

export const PROGRAMS = [
  "Online MBA",
  "MS Data Science",
  "MEd Leadership",
  "BS Nursing",
  "BS Computer Science",
  "BA Psychology",
];

export const AUDIENCES = [
  "Working professionals",
  "Recent graduates",
  "High school students",
  "Transfer students",
  "International students",
];

// Fictional. "Send to senior" is simulated, so no message reaches anyone.
export const SENIOR = { name: "Priya Shah", title: "Marketing Director", email: "priya@connected.example.edu" };

export const TIMEZONES = [
  { id: "America/New_York", label: "ET" },
  { id: "America/Chicago", label: "CT" },
  { id: "America/Denver", label: "MT" },
  { id: "America/Los_Angeles", label: "PT" },
];

// color:   the channel's colour in charts. The six stay apart for colour-blind readers.
// fields:  the text fields of this channel's copy, with the longest text allowed.
// maxRegistrations: the most sign-ups we expect from this channel, however much is spent.
// weight:  share of the budget before the audience is considered.
// fit:     multiplies the weight for audiences this channel reaches well or badly.
// minimum: below this budget the channel is not worth running.
export const CHANNELS = {
  google: {
    name: "Google Search",
    color: "#257de0",
    costPerRegistration: 45,
    maxRegistrations: 80,
    weight: 25,
    minimum: 300,
    fit: { "Transfer students": 1.3 },
    targeting: (brief) => `People searching for "${brief.program}" and similar programs`,
    reason: "Reaches people already looking for this kind of program, so intent is high.",
    fields: {
      headline1: { label: "Headline 1", max: 30 },
      headline2: { label: "Headline 2", max: 30 },
      headline3: { label: "Headline 3", max: 30 },
      description1: { label: "Description 1", max: 90 },
      description2: { label: "Description 2", max: 90 },
    },
  },
  meta: {
    name: "Meta",
    color: "#f47230",
    costPerRegistration: 30,
    maxRegistrations: 120,
    weight: 20,
    minimum: 200,
    fit: { "High school students": 1.6, "Working professionals": 0.8 },
    targeting: (brief) => `${brief.audience} on Facebook and Instagram, by interest and location`,
    reason: "Low cost per registration and wide reach, which helps fill seats quickly.",
    fields: {
      primaryText: { label: "Primary text", max: 125 },
      headline: { label: "Headline", max: 40 },
      description: { label: "Description", max: 30 },
    },
  },
  linkedin: {
    name: "LinkedIn",
    color: "#00b894",
    costPerRegistration: 70,
    maxRegistrations: 60,
    weight: 20,
    minimum: 500,
    fit: { "Working professionals": 1.6, "Recent graduates": 1.2, "High school students": 0 },
    targeting: (brief) => `${brief.audience}, by job title, industry and education`,
    reason: "Costs more per registration, but targets by job and education, which suits career-focused programs.",
    fields: {
      introText: { label: "Intro text", max: 150 },
      headline: { label: "Headline", max: 70 },
    },
  },
  retargeting: {
    name: "Retargeting",
    color: "#f2a600",
    costPerRegistration: 20,
    maxRegistrations: 40,
    weight: 15,
    minimum: 150,
    fit: {},
    targeting: (brief) => `Visitors of the ${brief.program} page in the last 30 days who did not register`,
    reason: "These people already know the program, so a reminder is cheaper than finding someone new.",
    fields: {
      headline: { label: "Headline", max: 30 },
      description: { label: "Description", max: 90 },
    },
  },
  email: {
    name: "Email",
    color: "#ee7fac",
    costPerRegistration: 8,
    maxRegistrations: 50,
    weight: 12,
    minimum: 0,
    fit: {},
    targeting: (brief) => `Past inquiries about ${brief.program} who agreed to receive email`,
    reason: "The list is already yours. The budget covers design and sending, not media.",
    fields: {
      subject: { label: "Subject", max: 60 },
      preheader: { label: "Preview text", max: 90 },
      body: { label: "Body", max: 1200, multiline: true },
    },
  },
  organic: {
    name: "Organic social",
    color: "#008a17",
    costPerRegistration: 12,
    maxRegistrations: 30,
    weight: 8,
    minimum: 0,
    fit: { "International students": 1.3 },
    targeting: () => "Followers of Connected University, students and alumni who share the post",
    reason: "Builds trust next to the ads. The budget covers content work, not media.",
    fields: {
      post: { label: "Post", max: 600, multiline: true },
    },
  },
};

export const LANDING_FIELDS = {
  headline: { label: "Headline", max: 80 },
  subheading: { label: "Subheading", max: 160 },
  body: { label: "Body", max: 900, multiline: true },
  button: { label: "Button", max: 25 },
  disclaimer: { label: "Disclaimer", max: 200 },
};

export const FORM_FIELD_TYPES = ["text", "email", "tel", "email_consent"];

export function textFieldsFor(asset) {
  if (asset.kind === "ad") return CHANNELS[asset.channel].fields;
  if (asset.kind === "landing") return LANDING_FIELDS;
  return { heading: { label: "Heading", max: 80 }, button: { label: "Button", max: 25 } };
}
