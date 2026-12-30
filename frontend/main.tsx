import { Message, Card, ActionCard } from "./ui/Card";
import { Gallery } from "./ui/Gallery";
import Training from "./Training";
import Essay from "./Essay";
import Radar from "./Radar";
import Settings, { useReminder } from "./Settings";
import { Flow, Row } from "./Flow";
import { Setup, type Route } from "./Flow";
import { read, write, defaults, type Plan } from "./local";
import Announcements from "./Announcements";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { units, transfer, skills } from "./bank";
import {
  dueToday,
  schedule,
  recordTransfer,
  answer,
  finish,
  initial,
  refresh,
  interval,
  type Stats,
} from "./progress";
import gull from "./gull.svg";
import "./style.css";

const base = units.flatMap((u) => u.qs);
const bank = [...base, ...transfer];
const key = "shorely.v2";
function load(): { stats: Stats; r: Round | null } {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return { stats: { ...initial(), ...saved?.stats }, r: saved?.r ?? null };
  } catch {
    return { stats: initial(), r: null };
  }
}
const icons = {
  news: "M4 3H20V21H4ZM8 8H16M8 12H16M8 16H12",
  star: "M12 2L15 8.5 22 9.5 17 15 18 22 12 18.5 6 22 7 15 2 9.5 9 8.5Z",
  lock: "M6 10H18Q20 10 20 12V20Q20 22 18 22H6Q4 22 4 20V12Q4 10 6 10M7 10V7A5 5 0 0 1 17 7V10",
  heart: "M12 21C-9 7 7 -2 12 7C17 -2 33 7 12 21Z",
  fire: "M12 22C0 21 3 10 7 7Q7 11 10 11Q14 7 11 2C23 9 23 21 12 22Z",
  check: "M4 12L10 18 21 6",
  book: "M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q18 3 12 6V20",
  map: "M2 6L9 3 15 6 22 3V18L15 21 9 18 2 21ZM9 3V18M15 6V21",
  user: "M5 21V19A7 5 0 0 1 19 19V21M12 3A4 4 0 1 0 12.01 3",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill={["star", "fire", "heart"].includes(name) ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
const tabs = ["闯关", "复习", "我的", "公告"];
type Round = {
  unit: number;
  queue: number[];
  index: number;
  score: number;
  choice: number;
  checked: boolean;
};
function App() {
  const [loaded] = useState(load);
  const toast = useReminder();
  const [exit, ask] = useState(false);
  const [plan, configure] = useState(() =>
    read<Plan>("shorely.plan", defaults),
  );
  const [route, change] = useState<Route | null>(() =>
    read("shorely.plan", null) || read(key, null) ? null : "welcome",
  );
  function open(next: Route | null) {
    change(next);
    window.scrollTo(0, 0);
  }
  const goal = plan.minutes === 20 ? 4 : plan.minutes === 10 ? 2 : 1;
  useEffect(() => {
    const onError = () => warn(true);
    window.addEventListener("shorely-error", onError);
    return () => window.removeEventListener("shorely-error", onError);
  }, []);

  const [stats, save] = useState(loaded.stats);
  const [time, tick] = useState(Date.now);
  const [page, go] = useState(0);
  const [r, set] = useState<Round | null>(loaded.r);
  const [warning, warn] = useState(false);
  useEffect(() => {
    try {
      if (
        route === "welcome" ||
        ((route === "goal" || route === "time" || route === "week") &&
          !read("shorely.plan", null))
      )
        return;
      localStorage.setItem(
        key,
        JSON.stringify({ stats, r: r && r.index < r.queue.length ? r : null }),
      );
    } catch {
      warn(true);
    }
  }, [stats, r]);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  const s = refresh(stats, time);
  const wait = Math.min(30, Math.ceil((s.since + interval - time) / 60000));
  const energy = s.hearts === 5 ? "体力已满" : wait + " 分钟后恢复 1 点体力";
  const due = dueToday(s, time);
  function start(unit: number) {
    const queue =
      unit === -2
        ? due.slice(0, 3)
        : unit < 0
          ? s.wrong
          : units[unit].qs.map((q) => bank.indexOf(q));
    set({ unit, queue, index: 0, score: 0, choice: -1, checked: false });
    window.scrollTo(0, 0);
  }
  if (route && ["welcome", "goal", "time", "week"].includes(route))
    return (
      <Setup
        route={route}
        open={open}
        finish={(p) => {
          write("shorely.plan", p);
          configure(p);
          open(null);
          go(0);
          if (route === "week" && !s.done && s.hearts && !read(key, null))
            start(0);
        }}
      />
    );
  const close = () => open(null);
  if (route === "test") return <Training close={close} />;
  if (route === "essay") return <Essay close={close} />;
  if (route === "radar") return <Radar close={close} />;
  if (route === "energy")
    return (
      <Flow
        title={s.hearts ? "学习体力" : "休息一会儿"}
        sub={energy}
        area="学习地图"
        back={close}
      >
        <img className="rest" src={gull} alt="" />
        <section className="recall">
          <h2>还可以免费复习</h2>
          <p>已通过的关卡、错题订正、隔天复测都不消耗体力。</p>
        </section>
        <button
          className="cta"
          onClick={() => {
            go(1);
            close();
          }}
        >
          去复习
        </button>
      </Flow>
    );
  if (route) return <Settings route={route} open={open} plan={plan} />;
  const header = (
    <header>
      <div>
        <strong>
          <img src={gull} alt="" />
          知岸 <small>Shorely</small>
        </strong>
        <button aria-label="查看连续天数、经验值与体力" onClick={() => go(2)}>
          <span>
            <Icon name="fire" />
            {s.streak}
          </span>
          <span>
            <Icon name="star" />
            {s.xp}
          </span>
          <span>
            <Icon name="heart" />
            {s.hearts}
          </span>
        </button>
      </div>
    </header>
  );
  if (r) {
    const { queue, index, unit, checked, choice, score } = r;
    const count = unit < 0 ? new Set(queue).size : units[unit].qs.length;
    const id = queue[index];
    if (id === undefined) {
      const missed = [...new Set(queue.slice(count))];
      return (
        <article className="center">
          <img src={gull} alt="" />
          <h1>
            {unit === -2 ? "复测完成" : unit < 0 ? "订正完成" : "顺利过关！"}
          </h1>
          <p>
            首次答对 {score} / {count} 题 · +{score * 10} XP
          </p>
          {unit >= 0 &&
            queue.slice(0, count).some((i) => s.due[i + base.length]) && (
              <p>已安排同考点复测，记得回来练习</p>
            )}
          <div className="report">
            <div>
              <small>连续学习</small>
              <b>{s.streak} 天</b>
            </div>
            <div>
              <small>完成订正</small>
              <b>{missed.length} 题</b>
            </div>
            <div>
              <small>今日练习</small>
              <b>{s.today} 轮</b>
            </div>
          </div>
          {missed.length > 0 ? (
            <div className="takeaways">
              <h2>本轮要记住的考点</h2>
              {missed.map((i) => (
                <details key={i}>
                  <summary>{skills[i % base.length]}</summary>
                  <p>{bank[i][0]}</p>
                  <b>{bank[i][1][bank[i][2]]}</b>
                  <p>{bank[i][3]}</p>
                </details>
              ))}
            </div>
          ) : (
            <p>全对！本轮没有待订正的题。</p>
          )}
          {due.length > 0 && (
            <button className="more" onClick={() => start(-2)}>
              还有 {due.length} 道复测题，继续练习 →
            </button>
          )}
          {unit >= 0 &&
            !due.length &&
            s.done < units.length &&
            s.hearts > 0 && (
              <button className="more" onClick={() => start(s.done)}>
                下一关 · {units[s.done].title} →
              </button>
            )}
          <button
            className="cta"
            onClick={() => {
              set(null);
              go(0);
            }}
          >
            返回学习地图
          </button>
        </article>
      );
    }
    const [prompt, options, right, why] = bank[id];
    const ok = right === choice;
    const review = unit < s.done || index >= count || !s.hearts;
    function next() {
      if (!checked) {
        const now = Date.now();
        const updated = answer(stats, id, ok, review, now);
        save(
          unit === -2 && index < count
            ? recordTransfer(updated, id, ok, now)
            : updated,
        );
        set({
          ...r!,
          checked: true,
          queue: ok ? queue : [...queue, id],
          score: score + Number(ok && index < count),
        });
      } else {
        if (index + 1 === queue.length) {
          const now = Date.now();
          const result = finish(stats, unit, score * 10, now);
          save(
            unit === stats.done
              ? schedule(
                  result,
                  queue.slice(0, count).map((i) => i + base.length),
                  now,
                )
              : result,
          );
        }
        window.scrollTo(0, 0);
        set({ ...r!, index: index + 1, choice: -1, checked: false });
      }
    }
    return (
      <article>
        {exit && (
          <div className="shade">
            <section role="dialog" aria-modal="true" aria-label="退出本轮">
              <h2>要退出本轮吗？</h2>
              <p>已答错的题会保留在错题本。本轮经验不会结算。</p>
              <button autoFocus className="cta" onClick={() => ask(false)}>
                继续答题
              </button>
              <button
                className="link"
                onClick={() => {
                  ask(false);
                  set(null);
                }}
              >
                退出本轮
              </button>
            </section>
          </div>
        )}
        <div className="row">
          <button aria-label="退出" onClick={() => ask(true)}>
            ✕
          </button>
          <progress
            aria-label="已掌握题数"
            value={count - new Set(queue.slice(index + Number(checked))).size}
            max={count}
          />
          <span style={{ color: "#fc5772" }}>
            <Icon name="heart" />
            {s.hearts}
          </span>
        </div>
        <p>
          {unit === -2 && index < count
            ? "隔天复测"
            : review
              ? "巩固练习 · 不消耗体力"
              : units[unit].title}
          {" · "}
          {index < count
            ? index + 1 + " / " + count
            : "待订正 " + new Set(queue.slice(index)).size + " 题"}
        </p>
        <h2>{prompt}</h2>
        {options.map((o, i) => (
          <button
            key={i}
            className={
              "option " +
              (checked && right === i
                ? "yes"
                : choice === i
                  ? checked
                    ? "no"
                    : "selected"
                  : "")
            }
            aria-pressed={choice === i}
            disabled={checked}
            onClick={() => set({ ...r, choice: i })}
          >
            {"ABCD"[i]}　{o}
          </button>
        ))}
        {checked && (
          <Message
            tone={ok ? "success" : "error"}
            title={
              ok ? "答对了！" : "正确答案 " + "ABCD"[right] + " · 稍后再练"
            }
            footer={"考点 · " + skills[id % base.length]}
          >
            {why}
          </Message>
        )}
        <button className="cta" disabled={choice < 0} onClick={next}>
          {!checked
            ? "提交答案"
            : index + 1 === queue.length
              ? "查看结果"
              : "继续"}
        </button>
      </article>
    );
  }
  const reviewCard = (
    <Card
      icon="book"
      title="错题本"
      meta={s.wrong.length ? s.wrong.length + " 题" : undefined}
      footer={
        s.wrong.length ? (
          <button className="cta" onClick={() => start(-1)}>
            开始订正
          </button>
        ) : null
      }
    >
      {s.wrong.length
        ? "先回想当时的思路，再看解析。复习不扣体力。"
        : "暂无错题，答错的题会自动收录。"}
    </Card>
  );
  const daily = (
    <Card
      icon="target"
      title="今日目标"
      meta={Math.min(goal, s.today) + " / " + goal}
      tone={s.today >= goal ? "success" : "plain"}
      footer={<progress aria-label="今日练习" value={s.today} max={goal} />}
    >
      {s.today >= goal
        ? "目标已达成，今天练习了 " + s.today + " 轮。"
        : "完成 " + goal + " 轮练习"}
    </Card>
  );
  return (
    <>
      {header}
      {toast}
      {warning && (
        <Message title="浏览器无法保存进度" tone="caution">
          关闭此页前请导出学习记录。
        </Message>
      )}
      <main>
        <nav>
          {(["map", "book", "user", "news"] as const).map((name, i) => (
            <button
              key={name}
              aria-current={i === page ? "page" : undefined}
              className={i === page ? "active" : ""}
              onClick={() => {
                go(i);
                window.scrollTo(0, 0);
              }}
            >
              <Icon name={name} />
              {tabs[i]}
              {i === 1 && due.length > 0 && <sup>{due.length}</sup>}
            </button>
          ))}
        </nav>
        {page === 3 ? (
          <div>
            {location.protocol !== "file:" && (
              <Row
                name="选岗雷达"
                value="按条件核对职位"
                click={() => open("radar")}
              />
            )}
            <Announcements />
          </div>
        ) : page === 0 ? (
          <div className="course">
            <div className="banner">
              <b>
                第 1 单元　·　{s.done} / {units.length} 关
              </b>
              <h1>{s.done === units.length ? "本单元已通关" : "行测启航"}</h1>
              <div>
                {s.done === units.length
                  ? "回顾已学考点，巩固薄弱项"
                  : "每关 3 题，练好一类题型"}
              </div>
              <div className="steps" aria-hidden="true">
                {units.map((u, i) => (
                  <em key={u.title} className={i < s.done ? "filled" : ""} />
                ))}
              </div>
            </div>
            <div className="tools">
              <button onClick={() => open("essay")}>申论微练习</button>
              <button onClick={() => open("test")}>限时训练</button>
              <button onClick={() => open("goal")}>学习计划</button>
            </div>
            {due.length > 0 && (
              <ActionCard
                title="隔天复测"
                subtitle={due.length + " 道题待练，点击开始"}
                icon="review"
                action={() => start(-2)}
              />
            )}
            {!s.hearts &&
              (s.wrong.length ? (
                <button className="notice" onClick={() => go(1)}>
                  {energy} · 去订正 →
                </button>
              ) : (
                <button className="notice" onClick={() => open("energy")}>
                  {energy} · 查看体力
                </button>
              ))}
            <div className="path">
              <svg viewBox="0 0 320 540" className="trail">
                <path
                  d="M160 66 C160 119 76 116 76 168 S160 218 160 270 S244 320 244 372 S160 422 160 474"
                  fill="none"
                  stroke="#c4d1ff"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="2 19"
                />
              </svg>
              {units.map((u, i) => {
                const done = i < s.done,
                  locked = i > s.done;
                return (
                  <button
                    key={i}
                    aria-label={
                      u.title +
                      (locked ? " 未解锁" : done ? " 重新练习" : " 开始挑战")
                    }
                    disabled={locked || (!done && !s.hearts)}
                    onClick={() => start(i)}
                    style={{
                      left: [120, 36, 120, 204, 120][i],
                      top: 30 + i * 102,
                    }}
                    className={
                      "node " + (locked ? "locked" : done ? "done" : "current")
                    }
                  >
                    <Icon name={locked ? "lock" : done ? "check" : "star"} />
                    <label>
                      {u.title}
                      {!locked && (
                        <small>{done ? "重新练习" : "开始挑战 →"}</small>
                      )}
                    </label>
                  </button>
                );
              })}
              <img className="friend" src={gull} alt="" />
              <i>✦</i>
              <i>✧</i>
              <i>✦</i>
            </div>
          </div>
        ) : (
          <div>
            {page === 1 ? (
              <>
                {s.today > 0 && !s.wrong.length && !due.length && (
                  <section className="center">
                    <img src={gull} alt="" />
                    <h2>今日复习已完成</h2>
                  </section>
                )}
                <Card
                  title="隔天复测"
                  icon="review"
                  tone="brand"
                  meta={due.length ? due.length + " 题待练" : undefined}
                  footer={
                    due.length ? (
                      <button className="cta" onClick={() => start(-2)}>
                        开始复测
                      </button>
                    ) : (
                      <button className="link" onClick={() => go(0)}>
                        回到学习地图 →
                      </button>
                    )
                  }
                >
                  {due.length
                    ? "换个情境，看看昨天的考点是否掌握。"
                    : Object.keys(s.due).length
                      ? "今天没有到期的新题，明天再来。"
                      : "首次过关后，次日会出现同考点的新题。"}
                </Card>
                {reviewCard}
                {s.wrong.map((id) => (
                  <Card key={id} title={skills[id % base.length]} icon="note">
                    {bank[id][0]}
                  </Card>
                ))}
              </>
            ) : (
              <>
                <div className="card-stack">
                  <Card
                    title="我的学习"
                    icon="target"
                    meta={
                      <button onClick={() => open("settings")}>
                        设置与隐私 ›
                      </button>
                    }
                    footer={
                      <button className="link" onClick={() => open("goal")}>
                        {plan.exam} · 每天 {plan.minutes} 分钟　›
                      </button>
                    }
                  >
                    <div className="profile-stats">
                      {[
                        ["连续学习", s.streak + " 天"],
                        ["经验值", s.xp + " XP"],
                        ["已通关", s.done + " 关"],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <small>{k}</small>
                          <b>{v}</b>
                        </div>
                      ))}
                    </div>
                  </Card>
                  <ActionCard
                    icon="review"
                    title={
                      "复测首次答对 " + s.passed + " / " + s.tested + " 题"
                    }
                    subtitle={
                      "待复测 " +
                      Object.keys(s.due).length +
                      " 题 · 今日到期 " +
                      due.length +
                      " 题"
                    }
                    action={() => go(1)}
                  />
                  <ActionCard
                    icon="info"
                    title={energy}
                    subtitle="答错扣 1 点，每 30 分钟恢复 1 点"
                    action={() => open("energy")}
                  />
                  <Message icon="note" title="本机学习记录" live={false}>
                    完成一轮即可打卡，每道题本轮首次答对可得 10
                    XP。进度仅保存在当前浏览器。
                  </Message>
                </div>
                <section>
                  <h2>复测记录</h2>
                  <p>
                    只统计每道复测题第一次作答。点击考点所在的关卡可以重练。
                  </p>
                  {units.map((u, i) => {
                    const tested = u.qs
                      .map((q) => base.indexOf(q) + base.length)
                      .filter((id) => id in s.first);
                    const missed = tested.filter((id) => !s.first[id]);
                    return (
                      <button
                        className="summary"
                        key={u.title}
                        disabled={i >= s.done}
                        onClick={() => start(i)}
                      >
                        {u.title}　
                        {tested.length
                          ? tested.length -
                            missed.length +
                            " / " +
                            tested.length
                          : "未复测"}
                        <small>
                          {missed.length
                            ? "首次答错 · " +
                              missed
                                .map((id) => skills[id - base.length])
                                .join("、")
                            : i < s.done
                              ? "重新练习 →"
                              : "尚未通关"}
                        </small>
                      </button>
                    );
                  })}
                </section>
                {daily}
              </>
            )}
          </div>
        )}
        <aside>
          {page !== 2 && daily}
          {page !== 1 && reviewCard}
        </aside>
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
function renderRoute() {
  root.render(location.hash === "#cards" ? <Gallery /> : <App />);
}
window.addEventListener("hashchange", renderRoute);
renderRoute();
