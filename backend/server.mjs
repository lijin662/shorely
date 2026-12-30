import { feeds, loadData, sync, search, failure } from "./national.mjs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, rename } from "node:fs/promises";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

export const source = "https://rsj.sh.gov.cn/tzpgg_17408/index.html";
const cache = new URL("./announcements.json", import.meta.url);
const temp = new URL("./announcements.tmp", import.meta.url);
const interval = 15 * 60 * 1000;

export function parse(html) {
  const rows = new Map();
  for (const [, block] of html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
    const link = block.match(
      /<a\b[^>]*?\shref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i,
    );
    const published = block.match(
      /<span\b[^>]*>\s*(\d{4}-\d{2}-\d{2})\s*<\/span>/i,
    )?.[1];
    if (!link || !published) continue;
    const url = new URL(link[1], source);
    if (
      url.origin !== new URL(source).origin ||
      !/^\/tzpgg_17408\/\d{8}\/\w+\.html$/.test(url.pathname)
    )
      continue;
    const id = url.pathname.split("/").pop().slice(0, -5);
    const title = link[2]
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .trim();
    if (title)
      rows.set(id, {
        id,
        title,
        published,
        url: url.origin + url.pathname,
        region: "上海",
        category: "事业单位",
      });
  }
  if (!rows.size) throw Error("未识别到公告，请检查来源页面");
  return [...rows.values()];
}

export function merge(previous, latest) {
  const rows = new Map([...previous, ...latest].map((row) => [row.id, row]));
  return [...rows.values()].sort((a, b) =>
    b.published.localeCompare(a.published),
  );
}

async function refresh() {
  const { stdout } = await promisify(execFile)(
    "curl",
    ["-q", "-fsS", "--max-time", "25", "-A", "Shorely/0.1", source],
    { maxBuffer: 4000000 },
  );
  const items = merge(state.items, parse(stdout));
  const next = { items, updatedAt: new Date().toISOString() };
  await writeFile(temp, JSON.stringify(next, null, 2));
  await rename(temp, cache);
  state = next;
  console.log(next.updatedAt, items.length, "条公告");
}

let state = { items: [], updatedAt: null };
export function query(snapshot, keyword) {
  const { items, updatedAt, error } = snapshot;
  return {
    source,
    updatedAt,
    stale:
      !!error ||
      !updatedAt ||
      Date.now() - Date.parse(updatedAt) > 2 * interval,
    error: error || null,
    items: items.filter((row) => row.title.includes(keyword)),
  };
}

async function main() {
  try {
    state = JSON.parse(await readFile(cache, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  await loadData();
  async function national() {
    await sync("--lists", "--jobs");
    setTimeout(national, 60 * 60 * 1000);
  }
  if (process.argv.includes("--once")) {
    await Promise.all([refresh(), sync("--lists", "--jobs")]);
    if (failure) process.exitCode = 1;
    return;
  }
  async function poll() {
    try {
      await refresh();
    } catch (e) {
      console.error(e.message);
      state.error = "最近一次采集失败";
    }
    setTimeout(poll, interval);
  }
  createServer((req, res) => {
    const url = new URL("http://localhost" + req.url);
    if (req.method === "GET" && url.pathname === "/api/v1/targets/positions") {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      return res.end(JSON.stringify(search(url.searchParams)));
    }
    if (
      req.method !== "GET" ||
      url.pathname !== "/api/v1/targets/announcements"
    ) {
      res.writeHead(404).end();
      return;
    }
    const sources = feeds.map(({ items, ...metadata }) => metadata);
    const latest = [state.updatedAt, ...feeds.map((f) => f.updatedAt)]
      .filter(Boolean)
      .sort()
      .at(-1);
    const stale =
      failure ||
      feeds.length < 65 ||
      feeds.some(
        (f) =>
          f.error ||
          !f.updatedAt ||
          Date.now() - Date.parse(f.updatedAt) > 7200000,
      );
    const items = merge(
      feeds
        .flatMap((f) => f.items)
        .filter(
          (r) =>
            !/农村信用合作社|筛选技巧|操作要点|使用方法|实操全解/.test(r.title),
        ),
      state.items.map((r) => ({ ...r, provider: "上海市人社局" })),
    );
    const result = query(
      { ...state, updatedAt: latest, items },
      (url.searchParams.get("q") || "").trim(),
    );
    res.writeHead(latest ? 200 : 503, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(
      JSON.stringify({
        ...result,
        source: undefined,
        sources,
        stale: stale || result.stale || !state.updatedAt,
      }),
    );
  }).listen(8788, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8788/api/v1/targets/announcements");
    poll();
    national().catch(console.error);
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
