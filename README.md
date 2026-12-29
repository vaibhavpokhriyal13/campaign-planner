# Campaign Planner

A marketing user turns an event brief into approved, ready-to-launch campaigns for a fictional university. The app suggests channels, writes the copy, blocks anything that breaks a rule, and launches (simulated) only when a person has approved every asset.

## Run it

Needs Node 20.9 or newer. No accounts, keys or `.env` file.

```bash
git clone <this repository> campaign-planner
cd campaign-planner
npm install
npm run dev
```

Open http://localhost:3000 and pick a demo user. Run the tests with `npm test`.

| User | Role | Access |
|---|---|---|
| Maya Torres | Marketing | Everything |
| Sam Reed | Admissions advisor | Nothing in the planner: the pages redirect and the API answers 403 |

## A two-minute tour

1. On the sign-in page, drag the budget: that forecast is the real planner logic, not a picture. Sign in as Maya, press **New plan**, open **Plan by chat** and send `Plan a webinar for the Online MBA on Jan 14 with $4,000`. Or fill in the form.
2. Drag a channel's slider, untick a channel or try **Most sign-ups**, and watch the forecast. Then approve the plan.
3. In **Drafts**, edit the first Google headline to `Guaranteed admission to our Online MBA`. Approval is blocked for two reasons: length and a promise.
4. Edit the form and remove the consent field. Approval is blocked again.
5. Fix both, approve everything, and launch. **Activity** lists each step.
6. Press **Visit** on a live ad to see its text, then **Pause and correct**: edit a draft, approve it again and relaunch.
7. Sign in as Sam to see the role check.

## How it fits together

```mermaid
flowchart LR
  UI["Pages and chat panel"] --> API["API routes<br/>role check, version check"]
  API --> Planner["lib/planner.js<br/>workflow and approval gates"]
  Planner --> Rules["lib/rules<br/>brief, recommendations, copy checks"]
  Planner --> Gen["lib/generators<br/>template or LLM"]
  API --> Store["lib/storage<br/>file or MongoDB"]
```

| Folder | What it does |
|---|---|
| `lib/catalog.js` | Programs, audiences and channels, with each channel's costs and text limits |
| `lib/planner.js` | Every action on a plan, and when it is allowed |
| `lib/rules/` | Pure functions: validate a brief, recommend channels, check copy |
| `lib/generators/` | One interface for writing copy, with a template version and an LLM version |
| `lib/storage/` | One interface for saving plans, with a file version and a MongoDB version |
| `lib/api.js`, `app/api/` | Thin routes. The shared wrapper does the role check, so a route can't skip it |
| `components/` | The user interface. `PlanView.js` holds the plan and sends every change; each step has its own file |

## Data model

One plan is one document.

```
plan
  id, version, status (planning, drafting, launched, paused), createdAt, sentToSenior
  brief      eventType, program, title, date, time, timezone, audience, goal, budget
  options[]  channel, audience, reason, budget, costPerRegistration, maxRegistrations, selected
  assets[]   id, kind (ad, landing, form), channel, content, source, variant, status, approvedBy
  live[]     name, assetId, kind, reference, budget, launchedAt
  audit[]    at, user, action, detail
```

## Key decisions

- **The audit log is stored inside the plan.** A change and its log entry are saved in one write, so there is never an approval without a record of it.
- **An approval belongs to exact text.** Editing or regenerating an approved asset removes its approval. Each request also carries the plan version the user is looking at. If someone changed the plan since, the server answers 409, so nobody approves text they have not seen.
- **A bad draft can be saved, but not approved.** People can work in steps, and the gate stays strict. The checks run again at launch.
- **The browser and the server share the same check code.** The browser uses it for feedback while typing. The server decides.
- **The LLM is optional and never trusted.** Its text goes through the same checks. If it fails, the templates take over. It never writes the registration form, because the consent field must always be there.
- **Two ways to split the budget.** "Best audience fit" weighs each channel by how well it reaches the audience. "Most sign-ups" fills the cheapest channel up to its limit, then the next. The sign-up limits stop a small audience, such as an email list, from promising endless registrations, and neither split spends money past a limit.
- **A second AI check can only add a problem.** With a Gemini key, text that passes the phrase list gets one more look for promises when someone approves it. If Gemini is down, the phrase list still applies.
- **A live campaign can be corrected.** Pausing opens the drafts again. Relaunching goes through the same gate as the first launch.
- **"Send to senior" informs, it does not block.** Marketing has full access, so a senior's answer is never required. The message is simulated.
- **Editing the brief keeps your work when it can.** New recommendations are made only if the program, audience or budget changes.
- **The live forecast runs the server's own code.** The sign-in demo, the new plan form and the sliders call the same `recommend()` and `totals()` functions as the API, so what you see while dragging is what gets saved. A slider saves once, when you let go.
- **Motion shows a change, and can be turned off.** Numbers count to their new value and a launch gets one burst of confetti. People who ask their system for less motion get none of it.
- **Unsaved edits are never lost silently.** They survive switching between drafts, they block a launch, and leaving the page asks first.
- **Chat has no power of its own.** It turns a sentence into a suggested action with a confirm button. The button calls the same API as the rest of the app, and it disappears if the plan changes first. It uses simple text matching, so it works offline.
- **The role comes from the server.** The signed cookie holds only an email address.

## Assumptions

- Cost per registration and the sign-up limits are planning assumptions, not measured data. Each one can be edited in the plan.
- The brief's budget covers every selected channel, including the small production cost of email and organic posts.
- Google's limits come from the assignment. For the other channels I treat common recommended lengths as hard limits.
- The promise check looks for known phrases. It is deliberately strict (any "guarantee" is blocked, except in an honest disclaimer), but it can't catch every wording, which is why a person still approves everything.
- Events are free to attend.
- Demo sign-in has no password, so reviewers can switch roles quickly.

## Tests

44 tests with Node's built-in runner. They cover the limits at the exact boundary, promises and disclaimers, the consent field, every approval gate, both roles on every planner route, outdated and simultaneous saves, LLM failure, both budget splits, brief edits, pausing and relaunching, how chat reads dates and amounts, and the full flow through the API. One test runs every template against the checks for every program, event type and audience.

## Deploy on Vercel

Import the repository and set two environment variables: `SESSION_SECRET` (a long random string) and `MONGODB_URI`. MongoDB is needed there because Vercel's disk is not permanent. To turn on LLM copy and the AI promise check, also set `GEMINI_API_KEY`. See `.env.example`.

## How I used AI tools

I used Claude Code as a coding assistant for the code, tests, interface and documentation. I decided what the product should do beyond the brief: sign-up limits, two ways to split the budget, pausing and correcting a live campaign, and a senior notification that never blocks. The result was checked with the automated tests and by going through the full flow in a browser.

## What I would build next

1. Connections to the real ad platforms, so a launch places real ads and "Visit" opens them.
2. Actual registrations per channel, to replace the assumed costs with measured ones.
3. Real sign-in, and a real notification with comments for the senior.
4. Pausing one channel instead of the whole plan.

## Credits

The typeface is Instrument Sans, under the SIL Open Font License (`app/fonts/OFL.txt`).
