import { Card, Message } from "./ui/Card";
import { useEffect, useState } from "react";
import { Flow, Row } from "./Flow";
import { begin, duration, questions, report, seconds, type Exam } from "./exam";
import { useSaved } from "./local";
const clock = (s: number) =>
  String(Math.floor(s / 60)).padStart(2, "0") +
  ":" +
  String(s % 60).padStart(2, "0");
export default function Training({ close }: { close: () => void }) {
  const [exam, set, persisted] = useSaved<Exam | null>("shorely.exam", null);
  const [sheet, show] = useState(false);
  const [now, tick] = useState(Date.now);
  const [check, view] = useState(-1);
  useEffect(() => {
    if (!exam || exam.end) return;
    const update = () => {
      const t = Date.now();
      tick(t);
      if (seconds(exam, t) === 0)
        set({ ...exam, end: exam.start + duration * 1000 });
    };
    update();
    const timer = setInterval(update, 500);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [exam]);
  function start() {
    const t = Date.now();
    tick(t);
    set(begin(t));
    show(false);
    view(-1);
  }
  if (!exam)
    return (
      <Flow
        area="考前冲刺"
        title="限时训练"
        sub="行测专项　·　练习节奏与取舍"
        back={close}
      >
        <Card title="判断推理 · 迷你模考" tone="brand">
          <p>
            10 道单选题　/　12 分钟
            <br />
            交卷后查看解析，未作答的题会单独列出。
          </p>
        </Card>
        <section>题型　　类比推理、逻辑判断</section>
        <section>计时　　退出后继续计时，到时自动交卷</section>
        <button className="cta" onClick={start}>
          开始计时
        </button>
      </Flow>
    );
  const left = seconds(exam, now);
  const { correct, wrong, empty } = report(exam);
  const i = check >= 0 ? check : exam.index;
  const [q, choices, right, why] = questions[i];
  function move(idx: number) {
    if (!exam) return;
    if (exam.end) view(idx);
    else set({ ...exam, index: idx });
    show(false);
  }
  if (exam.end && check < 0)
    return (
      <Flow
        area="考前冲刺"
        title="模考报告"
        sub="判断推理 · 迷你模考"
        back={close}
      >
        <section className="scorebox">
          <h1>
            答对 {correct} / {questions.length}
          </h1>
          <p>
            答错 {wrong} 题 · 未答 {empty} 题 · 用时 {clock(duration - left)}
          </p>
        </section>
        <h2>{empty ? "先看未作答的题" : wrong ? "回顾错题" : "全部答对！"}</h2>
        {exam.answers.map((a, j) => (
          <Row
            key={j}
            name={
              "第 " +
              (j + 1) +
              " 题 · " +
              (a < 0 ? "未答" : questions[j][2] === a ? "正确" : "答错")
            }
            value="查看解析"
            click={() => move(j)}
          />
        ))}
        <button
          className="cta"
          onClick={() => {
            if (confirm("新一轮将替换本次报告，确定重新训练吗？")) start();
          }}
        >
          重新训练
        </button>
      </Flow>
    );
  if (sheet)
    return (
      <Flow
        area="返回答题"
        title="答题卡"
        sub={"已答 " + (10 - empty) + " 题　·　剩余 " + clock(left)}
        back={() => show(false)}
      >
        <div className="sheet">
          {exam.answers.map((a, j) => (
            <button
              key={j}
              aria-label={"第" + (j + 1) + "题" + (a < 0 ? "未答" : "已答")}
              aria-pressed={a >= 0}
              onClick={() => move(j)}
            >
              {j + 1}
            </button>
          ))}
        </div>
        <Card title="准备交卷了吗？" tone="brand">
          <p>
            {empty ? "还有 " + empty + " 题未作答。" : "已答完全部试题。"}
            交卷后将无法修改。
          </p>
        </Card>
        <button className="cta" onClick={() => show(false)}>
          返回答题
        </button>
        <button
          className="link"
          onClick={() =>
            set({
              ...exam,
              end: Math.min(Date.now(), exam.start + duration * 1000),
            })
          }
        >
          确认交卷
        </button>
      </Flow>
    );
  return (
    <Flow
      area={exam.end ? "返回报告" : "暂离 · 继续计时"}
      back={() => (exam.end ? view(-1) : close())}
      title={q.includes("∶") ? "类比推理" : "逻辑判断"}
      sub={
        "第 " +
        (i + 1) +
        " / 10 题　·　" +
        (exam.end ? "答案解析" : "剩余 " + clock(left))
      }
    >
      {!persisted && (
        <Message tone="caution" title="当前答案无法保存">
          请在此页完成练习，离开后可能丢失进度。
        </Message>
      )}
      <h2>{q}</h2>
      {choices.map((choice, j) => (
        <button
          key={j}
          disabled={!!exam.end}
          aria-pressed={exam.answers[i] === j}
          className={
            "menu-row " +
            (exam.end
              ? right === j
                ? "correct"
                : exam.answers[i] === j
                  ? "incorrect"
                  : ""
              : "")
          }
          onClick={() => {
            if (!seconds(exam, Date.now())) return;
            const answers = [...exam.answers];
            answers[i] = j;
            set({ ...exam, answers });
          }}
        >
          {"ABCD"[j]}　{choice}
        </button>
      ))}
      {exam.end ? (
        <section>
          <h2>正确答案 {"ABCD"[right]}</h2>
          <p>{why}</p>
        </section>
      ) : null}
      <div className="pair">
        <button className="link" disabled={!i} onClick={() => move(i - 1)}>
          上一题
        </button>
        <button
          className="link"
          onClick={() =>
            i < 9 ? move(i + 1) : exam.end ? view(-1) : show(true)
          }
        >
          {i < 9 ? "下一题" : exam.end ? "返回报告" : "检查答案"}
        </button>
      </div>
      <button
        className="cta"
        onClick={() => (exam.end ? view(-1) : show(true))}
      >
        {exam.end ? "返回模考报告" : "查看答题卡"}
      </button>
    </Flow>
  );
}
