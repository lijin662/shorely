import { Card, Message, FactsCard, ActionCard } from "./ui/Card";
import { useState } from "react";
import { Flow } from "./Flow";
type Job = {
  name: string;
  unit: string;
  region: string;
  code: string;
  major: string;
  education: string;
  other: string;
  politics: string;
  degree: string;
  url: string;
  sheet: string;
};
export default function Radar({ close }: { close: () => void }) {
  const [region, area] = useState("");
  const [degree, edu] = useState("不限");
  const [major, field] = useState("");
  const [identity, change] = useState("不限");
  const [years, work] = useState("不限");
  const [result, set] = useState<{ items: Job[]; total: number } | null>(null);
  const [offset, page] = useState(0);
  const [selected, select] = useState<Job | null>(null);
  const [pending, wait] = useState(false);
  const [failed, fail] = useState(false);
  async function search(index: number) {
    wait(true);
    fail(false);
    try {
      const res = await fetch(
        "/api/v1/targets/positions?" +
          new URLSearchParams({
            q: major.trim(),
            region,
            offset: String(index),
          }),
        { signal: AbortSignal.timeout(12000) },
      );
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!Array.isArray(data.items)) throw Error();
      set(data);
      page(index);
      window.scrollTo(0, 0);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  function checks(j: Job) {
    const pairs = [
      [degree, j.education],
      [major.trim(), j.major],
      [identity, j.other],
      [years, j.other],
    ];
    return pairs
      .filter(([v]) => v && v !== "不限")
      .map(
        ([v, text]) =>
          v + " · " + (text?.includes(v) ? "字段包含此词" : "待核实"),
      );
  }
  const error = failed && (
    <Message tone="error" title="职位查询失败">
      请确认公告服务可用后重试。
    </Message>
  );
  if (selected)
    return (
      <Flow
        area="返回结果"
        title={selected.name}
        sub={selected.unit + " · " + selected.code}
        back={() => select(null)}
      >
        <Card title="需要核对的条件" tone="caution" icon="alert">
          {checks(selected).map((s) => (
            <p key={s}>{s}</p>
          ))}
          <p>仅做文字对照，不能确认报考资格。</p>
        </Card>
        <FactsCard
          title="岗位要求"
          fields={{
            学历与学位: [selected.education, selected.degree]
              .filter(Boolean)
              .join(" · "),
            专业: selected.major,
            政治面貌: selected.politics,
            其他要求: selected.other,
            工作表: selected.sheet,
          }}
          source={selected.url}
        />
        <button
          className="cta"
          onClick={() => {
            select(null);
            set(null);
          }}
        >
          返回筛选条件
        </button>
      </Flow>
    );
  if (result)
    return (
      <Flow
        area="修改条件"
        title="职位检索结果"
        sub={"共 " + result.total + " 条 · 按当前页条件文字命中数排序"}
        back={() => set(null)}
      >
        <small>
          学历、身份和经历只作对照，未排除缺少信息的岗位。请核对原表。
        </small>
        {!result.items.length && (
          <Card title="没有找到匹配的职位" tone="plain">
            <p>尝试缩短专业关键词或更换地区。</p>
            <button
              className="link"
              onClick={() => {
                area("");
                field("");
                edu("不限");
                change("不限");
                work("不限");
                set(null);
              }}
            >
              清除筛选条件
            </button>
          </Card>
        )}
        {[...result.items]
          .sort(
            (a, b) =>
              checks(b).filter((s) => s.includes("包含")).length -
              checks(a).filter((s) => s.includes("包含")).length,
          )
          .map((j, i) => (
            <ActionCard
              title={j.name}
              icon="note"
              key={i}
              subtitle={[j.region, j.unit, checks(j).join(" / ") || j.education]
                .filter(Boolean)
                .join(" · ")}
              action={() => {
                select(j);
                window.scrollTo(0, 0);
              }}
            />
          ))}
        {error}
        <div className="pair">
          <button
            className="link"
            disabled={!offset || pending}
            onClick={() => search(offset - 30)}
          >
            上一页
          </button>
          <button
            className="link"
            disabled={offset + 30 >= result.total || pending}
            onClick={() => search(offset + 30)}
          >
            下一页
          </button>
        </div>
      </Flow>
    );
  return (
    <Flow
      area="公告"
      title="选岗雷达"
      sub="按地区与关键词查职位，再逐项核对要求"
      back={close}
    >
      <label>
        报考地区
        <select value={region} onChange={(e) => area(e.target.value)}>
          <option value="">全部地区</option>
          {"全国 北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆"
            .split(" ")
            .map((v) => (
              <option key={v}>{v}</option>
            ))}
        </select>
      </label>
      <label>
        专业关键词
        <input
          value={major}
          placeholder="例如计算机"
          onChange={(e) => field(e.target.value)}
          maxLength={60}
        />
      </label>
      <label>
        学历
        <select value={degree} onChange={(e) => edu(e.target.value)}>
          {["不限", "大专", "本科", "硕士", "博士"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        毕业身份
        <select value={identity} onChange={(e) => change(e.target.value)}>
          {["不限", "应届", "往届"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        工作经历
        <select value={years} onChange={(e) => work(e.target.value)}>
          {["不限", "一年", "两年", "三年", "五年"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <small>仅作关键词初筛，不能判断报考资格，须核对公告及原表。</small>
      {error}
      <button className="cta" disabled={pending} onClick={() => search(0)}>
        {pending ? "正在查询…" : "查看匹配结果"}
      </button>
    </Flow>
  );
}
