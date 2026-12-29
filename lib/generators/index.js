import { hasGemini } from "../gemini.js";
import { llmGenerator } from "./llm.js";
import { templateGenerator } from "./template.js";

// One interface, two implementations:
//   generate({ brief, kind, channel, variant }) -> { fieldName: text }
// The LLM is used only when a key is set. If it fails, templates take over,
// so the user is never stuck. `source` records which one wrote the text.
export async function generateCopy(request) {
  if (hasGemini()) {
    try {
      return { content: await llmGenerator.generate(request), source: llmGenerator.name };
    } catch (error) {
      console.error("LLM failed, using templates instead:", error.message);
    }
  }
  return { content: await templateGenerator.generate(request), source: templateGenerator.name };
}

// The form is never written by an LLM: its consent field must always be there.
export function defaultForm() {
  return {
    heading: "Save your seat",
    button: "Register",
    fields: [
      { id: "name", type: "text", label: "Full name", required: true },
      { id: "email", type: "email", label: "Email", required: true },
      { id: "phone", type: "tel", label: "Phone (optional)", required: false },
      {
        id: "consent",
        type: "email_consent",
        label: "I agree to receive emails from Connected University about this event. I can unsubscribe at any time.",
        required: true,
      },
    ],
  };
}
