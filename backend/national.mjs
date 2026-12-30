import { readdir, readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
const data = new URL("./data/", import.meta.url);
export let feeds = [],
  jobs = [],
  failure = false;
export async function loadData() {
  const next = [],
    positions = [];
  const files = await readdir(data).catch((e) => {
    if (e.code === "ENOENT") return [];
    throw e;
  });
  for (const name of files.sort()) {
    if (!/^[a-z]+[_-].*\.json$/.test(name)) continue;
    const obj = JSON.parse(await readFile(new URL(name, data), "utf8"));
    if (obj.jobs)
      for (const row of obj.jobs)
        positions.push({ ...row, url: obj.url, title: obj.title });
    else if (obj.items) next.push(obj);
  }
  feeds = next;
  jobs = positions;
}
export async function sync(...args) {
  const here = fileURLToPath(new URL(".", import.meta.url));
  try {
    const { stderr } = await promisify(execFile)(
      here + ".venv/bin/python",
      ["collect.py", ...args],
      { cwd: here, timeout: 720000 },
    );
    if (stderr) console.warn(stderr);
    failure = false;
  } catch (e) {
    failure = true;
    console.error(e.message);
  }
  await loadData();
}
export function search(params) {
  const q = (params.get("q") || "").trim().slice(0, 80).toLowerCase();
  const offset = Math.max(0, Number.parseInt(params.get("offset")) || 0);
  const matches = jobs.filter(
    (j) =>
      (!params.get("region") || params.get("region") === j.region) &&
      (!params.get("category") || params.get("category") === j.category) &&
      (!q ||
        [j.unit, j.name, j.code, j.major, j.education, j.location].some((v) =>
          v?.toLowerCase().includes(q),
        )),
  );
  return { total: matches.length, items: matches.slice(offset, offset + 30) };
}
