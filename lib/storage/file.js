import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Stores every plan in one JSON file. Meant for local use and tests.
export function createFileStore(file) {
  let queue = Promise.resolve();

  async function readAll() {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      if (error.code === "ENOENT") return {};
      throw error;
    }
  }

  // Reads and writes run one after another. Windows refuses to replace a file while it is being read.
  function inOrder(work) {
    const result = queue.then(work);
    queue = result.catch(() => {});
    return result;
  }

  // Saves go to a temporary file first, so a crash can't leave a half-written file behind.
  const change = (work) =>
    inOrder(async () => {
      const plans = await readAll();
      const answer = work(plans);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(`${file}.tmp`, JSON.stringify(plans, null, 2));
      await rename(`${file}.tmp`, file);
      return answer;
    });

  return {
    async list() {
      return Object.values(await inOrder(readAll)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async get(id) {
      const plans = await inOrder(readAll);
      return Object.hasOwn(plans, id) ? plans[id] : null;
    },
    insert: (plan) => change((plans) => void (plans[plan.id] = plan)),
    // Saves only if nobody else saved since we read it. Returns false if they did.
    replace: (plan, expectedVersion) =>
      change((plans) => {
        if (plans[plan.id]?.version !== expectedVersion) return false;
        plans[plan.id] = plan;
        return true;
      }),
  };
}
