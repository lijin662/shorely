import { Message, Card } from "./ui/Card";
import { useEffect, useState } from "react";
import { Flow, Row, type Route, type Open } from "./Flow";
import { keys, read, write, exportData, type Plan } from "./local";
import { dayOf } from "./progress";

const reminder = { time: "20:30", weekdays: true, on: false, last: 0 };
export function useReminder() {
  const [message, set] = useState("");
  useEffect(() => {
    function check() {
      const prefs = read("shorely.reminder", reminder),
        now = new Date(),
        day = dayOf(now.getTime());
      if (
        !prefs.on ||
        prefs.last === day ||
        (prefs.weekdays && [0, 6].includes(now.getDay())) ||
        now.toTimeString().slice(0, 5) !== prefs.time
      )
        return;
      const msg = "今天的三道题准备好了，来练一轮吧。";
      if (!write("shorely.reminder", { ...prefs, last: day })) return;
      set(msg);
      try {
        if ("Notification" in window && Notification.permission === "granted")
          new Notification("知岸", { body: msg });
      } catch {
        /* In-page reminder remains available. */
      }
    }
    const timer = setInterval(check, 15000);
    return () => clearInterval(timer);
  }, []);
  return message ? (
    <div className="toast">
      <Message
        tone="brand"
        title="学习提醒"
        meta={
          <button aria-label="关闭提醒" onClick={() => set("")}>
            ✕
          </button>
        }
      >
        {message}
      </Message>
    </div>
  ) : null;
}
export default function Settings({
  route,
  open,
  plan,
}: {
  route: Route;
  open: Open;
  plan: Plan;
}) {
  const [prefs, edit] = useState(() => read("shorely.reminder", reminder));
  const [error, warn] = useState("");
  function back() {
    open("settings");
  }
  async function enable() {
    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        /* use in-app only */
      }
    }
    if (write("shorely.reminder", { ...prefs, on: true })) {
      edit({ ...prefs, on: true });
      back();
    } else warn("保存失败，请检查浏览器存储权限。");
  }
  if (route === "remind")
    return (
      <Flow
        title="学习提醒"
        area="设置与隐私"
        sub="网页打开时生效，关闭页面后不会后台推送"
        back={back}
      >
        <label>
          提醒时间
          <input
            type="time"
            value={prefs.time}
            onChange={(e) => edit({ ...prefs, time: e.target.value })}
          />
        </label>
        <label>
          重复
          <select
            value={prefs.weekdays ? "work" : "all"}
            onChange={(e) =>
              edit({ ...prefs, weekdays: e.target.value === "work" })
            }
          >
            <option value="work">周一至周五</option>
            <option value="all">每天</option>
          </select>
        </label>
        <Card title="消息预览" tone="brand">
          <p>知岸 · 今天的三道题准备好了，来练一轮吧。</p>
        </Card>
        <button className="cta" onClick={enable} disabled={!prefs.time}>
          {prefs.on ? "保存提醒" : "开启提醒"}
        </button>
        <button
          className="link"
          onClick={() => {
            if (prefs.on) {
              write("shorely.reminder", { ...prefs, on: false });
              edit({ ...prefs, on: false });
            }
            back();
          }}
        >
          {prefs.on ? "关闭提醒" : "暂时跳过"}
        </button>
        {error}
      </Flow>
    );
  if (route === "privacy")
    return (
      <Flow title="数据与隐私" area="设置与隐私" back={back}>
        <Card title="学习记录保存在本机" tone="plain">
          <p>
            学习计划、答题进度、申论草稿、练习报告、提醒和公告收藏都保存在当前浏览器。清除网站数据后不能恢复。
          </p>
        </Card>
        <Card title="什么时候访问网络？" tone="plain">
          <p>
            查看公告和职位时会请求公告服务。职位关键词、地区、考试类型会发送到该服务。原文链接将打开第三方网站。
          </p>
          <p>本机申论提示不上传答案。导出的文件包含个人草稿，请妥善保管。</p>
        </Card>
      </Flow>
    );
  if (route === "account")
    return (
      <Flow title="学习账号" area="设置与隐私" sub="本机学习模式" back={back}>
        <Card title="当前无需登录" tone="plain">
          <p>
            此版本尚未接入短信和云同步。你可以下载一份包含练习进度和草稿的记录。
          </p>
        </Card>
        <button className="cta" onClick={exportData}>
          导出学习记录
        </button>
        <button className="link" onClick={() => open(null)}>
          继续使用本机进度
        </button>
      </Flow>
    );
  if (route === "erase")
    return (
      <Flow
        title="清除本机学习记录"
        area="设置与隐私"
        sub="此操作无法撤销"
        back={back}
      >
        <Card tone="error" icon="alert" title="以下内容将被清除">
          <p>
            当前浏览器中的知岸学习计划、答题进度、复测、错题、申论草稿、模考报告、公告收藏和提醒。
          </p>
        </Card>
        <Row name="导出学习记录" value="先保存一份" click={exportData} />
        <button className="cta" onClick={back}>
          取消，保留记录
        </button>
        <button
          className="link warning"
          onClick={() => {
            try {
              for (const k of keys) localStorage.removeItem(k);
              location.reload();
            } catch {
              warn("清除失败，请检查存储权限。");
            }
          }}
        >
          确认清除本机记录
        </button>
        {error}
      </Flow>
    );
  return (
    <Flow
      title="设置与隐私"
      area="我的"
      sub="管理你的学习偏好与数据"
      back={() => open(null)}
    >
      <Row name="备考目标" value={plan.exam} click={() => open("goal")} />
      <Row
        name="每日目标"
        value={plan.minutes + " 分钟"}
        click={() => open("time")}
      />
      <Row
        name="学习提醒"
        value={prefs.on ? prefs.time : "未开启"}
        click={() => open("remind")}
      />
      <Row name="学习账号" value="本机模式" click={() => open("account")} />
      <Row name="数据与隐私" value="查看" click={() => open("privacy")} />
      <Row name="导出学习记录" value="本机副本" click={exportData} />
      <button className="link warning" onClick={() => open("erase")}>
        清除本机学习记录
      </button>
    </Flow>
  );
}
