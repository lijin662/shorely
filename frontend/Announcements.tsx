import { Message } from "./ui/Card";
import Positions from "./Positions";
import { useEffect, useState } from "react";

type Notice = {
  region?: string;
  category?: string;
  provider?: string;
  id: string;
  title: string;
  published: string;
  url: string;
};
type Feed = { updatedAt: string; stale: boolean; items: Notice[] };

const store = "shorely.saved.notices.v1";
function valid(item: Notice) {
  return (
    typeof item?.title === "string" &&
    typeof item.id === "string" &&
    typeof item.published === "string" &&
    (/^https:\/\/www\.gwy\.com\/[a-z]+\/\d+\.html$/.test(item.url) ||
      /^https:\/\/rsj\.sh\.gov\.cn\/tzpgg_17408\/\d{8}\/\w+\.html$/.test(
        item.url,
      ))
  );
}
function favorites(): Notice[] {
  try {
    return JSON.parse(localStorage.getItem(store) ?? "[]").filter(valid);
  } catch {
    return [];
  }
}
export default function Announcements() {
  const [saved, save] = useState(favorites);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [filter, setFilter] = useState("");
  const [tab, switchTab] = useState(0);
  const onlySaved = tab === 1;
  const [region, area] = useState("");
  const [category, kind] = useState("");
  const [limit, more] = useState(30);
  const regions =
    "北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆".split(
      " ",
    );

  const [attempt, retry] = useState(0);
  const [warning, warn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, fail] = useState(false);
  const file = location.protocol === "file:";
  useEffect(() => {
    if (file) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);
    let active = true;
    setLoading(true);
    fail(false);
    fetch("/api/v1/targets/announcements", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data: Feed = await response.json();
        if (
          !data.items?.every(valid) ||
          !Number.isFinite(Date.parse(data.updatedAt))
        )
          throw Error();
        if (active) setFeed(data);
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => {
        clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt, file]);
  function toggle(item: Notice, marked: boolean) {
    const changes = marked
      ? saved.filter((n) => n.id !== item.id)
      : [item, ...saved];
    save(changes);
    try {
      localStorage.setItem(store, JSON.stringify(changes));
      warn(false);
    } catch {
      warn(true);
    }
  }
  const rows = (onlySaved ? saved : (feed?.items ?? [])).filter(
    (item) =>
      item.title.includes(filter.trim()) &&
      (!region || (item.region ?? "上海") === region) &&
      (!category || (item.category ?? "事业单位") === category),
  );
  return (
    <div className="notices">
      <section className="recall">
        <h2>招考公告与职位</h2>
        <p>
          汇集上海市人社局和上岸鸭公考的招考信息。第三方转载及历史公告可能已过期，请以招录机关原文为准。
        </p>
        {file ? (
          <Message title="离线版不更新公告">联网后可查看官网。</Message>
        ) : (
          <>
            {feed && (
              <small>
                最近采集于 {new Date(feed.updatedAt).toLocaleString("zh-CN")}
                {(feed.stale || failed) && " · 缓存可能已过期"}
              </small>
            )}
            {failed && (
              <Message tone="caution" title="暂时无法更新公告">
                可查看已收藏的内容。
              </Message>
            )}
            <button
              className="refresh"
              disabled={loading}
              onClick={() => retry((a) => a + 1)}
            >
              {loading ? "正在读取…" : "刷新列表"}
            </button>
          </>
        )}
      </section>
      <section>
        <div className="switcher">
          {[
            "全部公告",
            "已收藏 " + saved.length,
            ...(file ? [] : ["查职位"]),
          ].map((name, i) => (
            <button
              key={i}
              aria-pressed={tab === i}
              onClick={() => switchTab(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="filters">
          <select
            aria-label="考试类型"
            value={category}
            onChange={(e) => kind(e.target.value)}
          >
            <option value="">全部考试</option>
            {["国考", "省考", "事业单位"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="地区"
            value={region}
            onChange={(e) => area(e.target.value)}
          >
            <option value="">全部地区</option>
            {["全国", ...regions].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        {tab === 2 ? (
          <Positions
            key={category + region}
            region={region}
            category={category}
            attempt={attempt}
          />
        ) : (
          <>
            <input
              type="search"
              aria-label="搜索公告标题"
              placeholder="搜索公告标题，如大学、医院"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            {warning && (
              <Message tone="error" title="无法保存收藏">
                离开后可能丢失。
              </Message>
            )}
            <p>
              <small>{rows.length} 条公告 · 按发布栏目筛选</small>
            </p>
            {rows.slice(0, limit).map((item) => {
              const marked = saved.some((n) => n.id === item.id);
              return (
                <div className="listing" key={item.id}>
                  <a href={item.url} target="_blank" rel="noreferrer">
                    {item.title} ↗
                  </a>
                  <div>
                    <small>
                      {item.region ?? "上海"} · {item.category ?? "事业单位"}
                      <br />
                      {item.published} · {item.provider ?? "上海市人社局"}
                    </small>
                    <button
                      aria-pressed={marked}
                      onClick={() => toggle(item, marked)}
                    >
                      {marked ? "★ 已收藏" : "☆ 收藏"}
                    </button>
                  </div>
                </div>
              );
            })}
            {!rows.length && (
              <Message
                title={
                  onlySaved && !saved.length
                    ? "还没有收藏公告。"
                    : !onlySaved && !feed
                      ? "暂无可用数据。"
                      : "没有符合条件的公告。"
                }
              />
            )}
            {limit < rows.length && (
              <button className="refresh" onClick={() => more(limit + 30)}>
                查看更多公告
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
