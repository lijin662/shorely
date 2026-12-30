import { Card } from "./ui/Card";
import { useState, type ReactNode } from "react";
import gull from "./gull.svg";
import coast from "./coast.svg";
import { defaults, exams, read, type Plan } from "./local";
import "./flow.css";
export type Route =
  | "welcome"
  | "goal"
  | "time"
  | "week"
  | "essay"
  | "test"
  | "settings"
  | "remind"
  | "privacy"
  | "account"
  | "erase"
  | "radar"
  | "energy";
export type Open = (route: Route | null) => void;
export function Flow({
  title,
  sub,
  area,
  back,
  children,
}: {
  title: string;
  sub?: string;
  area: string;
  back: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flow">
      <div className="crumb">
        <button onClick={back}>‹　{area}</button>
        <b>知岸</b>
      </div>
      <h1>{title}</h1>
      {sub && <p className="subtitle">{sub}</p>}
      {children}
    </div>
  );
}
export function Row({
  name,
  value,
  click,
}: {
  name: string;
  value: string;
  click: () => void;
}) {
  return (
    <button className="menu-row" onClick={click}>
      <b>{name}</b>
      <small>{value}　›</small>
    </button>
  );
}
export function Setup({
  route,
  open,
  finish,
}: {
  route: Route;
  open: Open;
  finish: (plan: Plan) => void;
}) {
  const prior = read<Plan | null>("shorely.plan", null);
  const [plan, update] = useState(prior ?? defaults);
  if (route === "welcome")
    return (
      <div className="flow welcome">
        <img className="cover" src={coast} alt="" />
        <img className="bird" src={gull} alt="知岸海鸥" />
        <h1>知岸</h1>
        <h2>每天三题，离上岸近一点</h2>
        <p>
          用几分钟练一个题型，第二天换题再试。
          <br />
          你可以先体验，再设置备考计划。
        </p>
        <button className="cta" onClick={() => open("goal")}>
          制定我的计划
        </button>
        <button className="link" onClick={() => finish(defaults)}>
          直接体验
        </button>
      </div>
    );
  const step = route === "goal" ? 1 : route === "time" ? 2 : 3;
  return (
    <Flow
      area="开始备考"
      title={["选择备考目标", "每天想练多久？", "你的第一周"][step - 1]}
      sub={
        "第 " +
        step +
        " 步 / 3　·　" +
        (step === 1
          ? "之后可以在设置中修改"
          : step === 2
            ? "先从能坚持的目标开始"
            : plan.exam + " · 每天约 " + plan.minutes + " 分钟")
      }
      back={() =>
        open(
          step === 1
            ? prior
              ? null
              : "welcome"
            : step === 2
              ? "goal"
              : "time",
        )
      }
    >
      {step === 1 &&
        exams.map((exam) => (
          <button
            key={exam}
            className="menu-row"
            aria-pressed={plan.exam === exam}
            onClick={() => update({ ...plan, exam })}
          >
            {exam}
            <small>{plan.exam === exam ? "已选择" : "选择"}</small>
          </button>
        ))}
      {step === 2 &&
        [5, 10, 20].map((minutes, i) => (
          <button
            key={minutes}
            className="tile"
            aria-pressed={plan.minutes === minutes}
            onClick={() => update({ ...plan, minutes })}
          >
            <b>{["轻松起步", "稳步前进", "集中训练"][i]}</b>
            <p>
              {minutes} 分钟　·　
              {["每天一关", "一关新题和一轮复习", "两关新题和两轮巩固"][i]}
            </p>
          </button>
        ))}
      {step === 3 && (
        <>
          <Card title="第 1 天 · 从逻辑填空开始" tone="brand">
            <p>先用 3 道题熟悉语境线索，再完成订正。</p>
          </Card>
          <Card title="第 2 至 5 天 · 复习加新题" tone="plain">
            <p>
              先做同考点新题，再按进度解锁类比推理、数量关系、资料分析和逻辑判断。
            </p>
          </Card>
          <Card title="第 6 至 7 天 · 回顾一周" tone="plain">
            <p>根据复测结果找出薄弱考点，周日做一次限时练习。</p>
          </Card>
        </>
      )}
      <button
        className="cta"
        onClick={() =>
          step === 3 ? finish(plan) : open(step === 1 ? "time" : "week")
        }
      >
        {step === 1
          ? "下一步"
          : step === 2
            ? "生成学习计划"
            : prior
              ? "保存计划"
              : "开始第一关"}
      </button>
    </Flow>
  );
}
