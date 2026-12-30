import { Message, Card } from "./ui/Card";
import { Flow, Row } from "./Flow";
import { useSaved } from "./local";
const material =
  "过去，青禾社区服务站下午五点关门，上班族常常来不及办理业务。居民还反映，社区通知只发在手机群里，部分老人看不到。\n\n社区把每周三的服务时间延长至晚上八点，在各楼栋设置纸质公告栏，并安排志愿者为行动不便的居民上门代办。";
const prompts = [
  {
    title: "归纳概括",
    task: "概括青禾社区改善服务的主要做法，分条作答。",
    points: [
      [
        "每周三延时服务至晚八点。",
        "注意上班族下班的时间，服务站做了什么调整？",
        /延时|延长|晚.{0,3}[8八]点/,
      ],
      [
        "各楼栋增设纸质公告栏。",
        "哪种渠道让不用手机的老人也能看到信息？",
        /纸质|公告栏|宣传栏/,
      ],
      [
        "志愿者为行动不便者上门代办。",
        "再读最后一句，谁不方便到服务站？志愿者提供了什么服务？",
        /上门|代办/,
      ],
    ],
  },
  {
    title: "综合分析",
    task: "结合材料，解释社区服务为什么要考虑不同居民的需求。",
    points: [
      [
        "居民作息、信息获取方式和行动能力存在差异。",
        "不同群体的困难有何差异？",
        /差异|不同|多样/,
      ],
      [
        "延时服务和线下通知分别缓解时间与信息障碍。",
        "举出两种服务调整的实例。",
        /延时|公告栏|纸质/,
      ],
      [
        "主动上门能提升公共服务的可及性。",
        "服务方式改变会带来什么效果？",
        /便利|可及|方便|覆盖/,
      ],
    ],
  },
  {
    title: "提出对策",
    task: "提出两条补充措施，并说明如何了解实施效果。",
    points: [
      [
        "开通电话预约，方便居民错峰办理。",
        "不用手机的人如何预约？",
        /电话|预约/,
      ],
      [
        "设置流动服务点，让办理地点更近。",
        "怎样缩短居民跑腿距离？",
        /流动|就近|服务点/,
      ],
      [
        "定期回访，按意见调整安排。",
        "如何确定建议是否有效？",
        /回访|反馈|调查|意见/,
      ],
    ],
  },
  {
    title: "应用文写作",
    task: "为居民拟一则延时服务通知，说明时间、事项及发布单位。",
    points: [
      ["关于延时服务的通知", "文种是否明确？", /通知/],
      [
        "各位居民：每周三服务站延长办理时间至晚八点，欢迎前来办理业务。",
        "时间与业务是否交代清楚？",
        /周三.*[八8]点/,
      ],
      ["青禾社区服务站", "发布单位是谁？", /青禾社区/],
    ],
  },
] as const;
type Draft = {
  topic: number;
  step: number;
  text: string;
  first: string;
  from: number;
};
const blank: Draft = { topic: 0, step: 0, text: "", first: "", from: 0 };
export default function Essay({ close }: { close: () => void }) {
  const [d, set, persisted] = useSaved("shorely.essay", blank);
  const { topic, step, text, first, from } = d;
  const task = prompts[topic];
  const found = task.points.filter((p) => p[2].test(text));
  const missed = task.points.filter((p) => !p[2].test(text));
  function move(s: number, extra: Partial<Draft> = {}) {
    set({ ...d, step: s, ...extra });
    window.scrollTo(0, 0);
  }
  function select(topic: number) {
    if (
      topic !== d.topic &&
      text &&
      !confirm("切换题型会替换当前草稿，确定切换吗？")
    )
      return;
    move(1, topic === d.topic ? { from: 0 } : { ...blank, step: 1, topic });
  }
  const titles = [
    "申论微练习",
    "阅读材料",
    "写出你的答案",
    "再想一步",
    "补充作答",
    "要点对照",
  ];
  const back = () => (step === 0 ? close() : move([0, from, 0, 2, 3, 0][step]));
  return (
    <Flow
      title={titles[step]}
      area="申论私教"
      sub={
        step === 0
          ? "从读懂材料，到写出一个完整要点"
          : task.title + "　·　练习示例，非官方评分"
      }
      back={back}
    >
      {step === 0 && (
        <>
          <Card title="今日任务 · 归纳概括" tone="brand">
            <p>
              社区服务如何更贴近居民需求？
              <br />1 则材料　·　100 字以内　·　约 8 分钟
            </p>
          </Card>
          <button className="cta" onClick={() => select(0)}>
            阅读材料
          </button>
          {text && (
            <Row
              name={task.title + "草稿"}
              value="继续作答"
              click={() => move(2)}
            />
          )}
          <h2>更多题型</h2>
          {prompts.slice(1).map((p, i) => (
            <Row
              key={i}
              name={p.title}
              value="专项练习"
              click={() => select(i + 1)}
            />
          ))}
        </>
      )}
      {step === 1 && (
        <>
          <Card title="材料一 · 社区服务站" tone="plain">
            <p style={{ whiteSpace: "pre-line" }}>{material}</p>
          </Card>
          <Card title="作答要求" tone="brand">
            <p>{task.task}不超过 100 字。</p>
          </Card>
          <button className="cta" onClick={() => move(from || 2)}>
            {from ? "返回作答" : "开始作答"}
          </button>
        </>
      )}
      {(step === 2 || step === 4) && (
        <>
          <Row
            name="材料一"
            value="重新阅读"
            click={() => move(1, { from: step })}
          />
          <p>{task.task}</p>
          {step === 4 && (
            <Card title="原答案" tone="plain">
              <p>{first}</p>
            </Card>
          )}
          <textarea
            aria-label="申论答案"
            value={text}
            onChange={(e) =>
              set({
                ...d,
                text: Array.from(e.target.value).slice(0, 100).join(""),
              })
            }
            placeholder="在这里分条写下你的要点…"
          />
          <Message
            icon={persisted ? "note" : "alert"}
            tone={persisted ? "info" : "error"}
            live={!persisted}
            title={persisted ? "本机草稿" : "未能保存草稿"}
            meta={Array.from(text).length + " / 100 字"}
          >
            {!persisted
              ? "请先复制答案，离开此页后内容会丢失。"
              : text
                ? "可稍后回来继续作答。"
                : "写下第一条要点，草稿会自动保存在本机。"}
          </Message>
          <button
            className="cta"
            disabled={!text.trim()}
            onClick={() => (step === 2 ? move(3, { first: text }) : move(5))}
          >
            {step === 2 ? "提交并获取提示" : "查看要点对照"}
          </button>
        </>
      )}
      {step === 3 && (
        <>
          <Card title="已识别的关键词" tone="plain">
            <p>
              {found.map((p) => text.match(p[2])?.[0]).join("、") ||
                "暂未匹配到参考词，请结合材料自查。"}
            </p>
          </Card>
          <section className="recall">
            <h2>{missed.length ? "再读一次材料" : "检查表达是否具体"}</h2>
            <p>
              {missed[0]?.[1] ??
                "参考词已覆盖。请检查对象、时间、做法是否完整。"}
            </p>
          </section>
          <small>本机关键词提示可能漏掉同义表达，不能判断答案对错。</small>
          <Row
            name="返回材料"
            value="重新阅读"
            click={() => move(1, { from: 3 })}
          />
          <button className="cta" onClick={() => move(4)}>
            补充作答
          </button>
          <button className="link" onClick={() => move(5)}>
            查看参考要点
          </button>
        </>
      )}
      {step === 5 && (
        <>
          <Card title="参考要点" tone="brand">
            {task.points.map(([point]) => (
              <p key={point}>{point}</p>
            ))}
          </Card>
          <Card title="我的回答" tone="plain">
            <p style={{ whiteSpace: "pre-line" }}>{text}</p>
            {first !== text && (
              <details>
                <summary>查看修改前答案</summary>
                {first}
              </details>
            )}
          </Card>
          <Row name={task.title} value="重写本题" click={() => move(2)} />
          <button
            className="cta"
            onClick={() => {
              move(0);
              close();
            }}
          >
            完成练习
          </button>
        </>
      )}
    </Flow>
  );
}
