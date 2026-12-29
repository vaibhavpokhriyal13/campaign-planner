const TIMEOUT_MS = 20000;

export const hasGemini = () => Boolean(process.env.GEMINI_API_KEY);

// Sends one prompt to Gemini and returns the JSON it answers with, in the shape of `schema`.
export async function askGemini(prompt, schema) {
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: schema },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Gemini answered with status ${response.status}`);

  const data = await response.json();
  return JSON.parse(data.candidates[0].content.parts.map((part) => part.text ?? "").join(""));
}
