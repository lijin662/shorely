import { useEffect, useState } from "react";
type Job = {
  name: string;
  unit: string;
  count: string;
  code: string;
  education: string;
  degree: string;
  major: string;
  location: string;
  region: string;
  politics: string;
  other: string;
  title: string;
  category: string;
  url: string;
  sheet: string;
};
type Results = { items: Job[]; total: number };
export default function Positions({
  region,
  category,
  attempt,
}: {
  region: string;
  category: string;
  attempt: number;
}) {
  const [q, set] = useState("");
  const [offset, page] = useState(0);
  const [result, update] = useState<Results | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    update(null);
    fail(false);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          "/api/v1/targets/positions?" +
            new URLSearchParams({
              q,
              region,
              category,
              offset: String(offset),
            }),
          { signal: controller.signal },
        );
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!controller.signal.aborted) update(data);
      } catch {
        if (!controller.signal.aborted) fail(true);
      }
    }, 220);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [q, region, category, offset, attempt]);
  return (
    <>
      <input
        type="search"
        aria-label="搜索岗位"
        placeholder="单位、职位、代码、专业或学历"
        value={q}
        onChange={(e) => {
          set(e.target.value);
          page(0);
        }}
      />
      <p>
        <small>
          仅列出已解析的职位表，含往年岗位。国考按工作地点筛选。请下载原表核对完整条件和报名期限。
        </small>
      </p>
      {failed ? (
        <p>职位查询失败，请刷新重试。</p>
      ) : !result ? (
        <p>正在查询…</p>
      ) : (
        <>
          <b>找到 {result.total.toLocaleString("zh-CN")} 个职位</b>
          {result.items.map((j, i) => (
            <article className="listing" key={offset + i + j.url + j.code}>
              <small>
                {j.category} · {j.location || j.region} · 招 {j.count} 人
              </small>
              <h3>{j.name}</h3>
              {j.unit} <br />
              <small>
                {j.code} · {j.education} {j.degree}
              </small>
              <details>
                <summary>专业与其他条件</summary>
                <p>{j.major || "专业要求见原表"}</p>
                <p>{[j.politics, j.other].filter(Boolean).join(" · ")}</p>
                <small>工作表 · {j.sheet}</small>
              </details>
              <a href={j.url} target="_blank" rel="noreferrer">
                {j.title} ↗
              </a>
            </article>
          ))}
          <div className="switcher">
            <button
              disabled={!offset}
              onClick={() => {
                page(offset - 30);
                window.scrollTo(0, 0);
              }}
            >
              上一页
            </button>
            {result.total > 0 && (
              <small>
                {offset / 30 + 1} / {Math.ceil(result.total / 30)}
              </small>
            )}
            <button
              disabled={offset + 30 >= result.total}
              onClick={() => {
                page(offset + 30);
                window.scrollTo(0, 0);
              }}
            >
              下一页
            </button>
          </div>
        </>
      )}
    </>
  );
}
