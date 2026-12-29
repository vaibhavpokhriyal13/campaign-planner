// Calls our API. Always throws an Error with `status` and `issues` when something goes wrong.
export async function request(path, { method = "GET", body } = {}) {
  const fail = (message, status, issues = []) => Object.assign(new Error(message), { status, issues });

  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw fail("Can’t reach the server. Check your connection and try again.", 0);
  }

  const data = await response.json().catch(() => ({ error: "The server did not answer properly. Try again." }));
  if (response.status === 401 && !path.endsWith("/login")) window.location.href = "/login";
  if (!response.ok) throw fail(data.error, response.status, data.issues);
  return data;
}
