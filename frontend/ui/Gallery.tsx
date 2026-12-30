import { Card, Message, ActionCard } from "./Card";
import { useState } from "react";
export function Gallery() {
  const [count, set] = useState(0);
  return (
    <div className="flow">
      <div className="crumb">
        <a href={location.pathname}>‹　知岸</a> Shorely UI
      </div>
      <h1>卡片与消息</h1>
      <p>同一套结构，从一条消息到一项学习任务。</p>
      <Card
        title="隔天复测"
        tone="brand"
        icon="review"
        meta="3 道题"
        footer={
          <button
            className="cta"
            onClick={() => set((v) => Math.min(v + 1, 3))}
          >
            模拟完成一题
          </button>
        }
      >
        用不同情境，检验昨天学过的考点。
      </Card>
      <Card
        title="今日目标"
        icon="target"
        meta={count + " / 3"}
        footer={<progress value={count} max={3} aria-label="示例进度" />}
      >
        {count === 3 ? "今日目标已完成" : "再练 " + (3 - count) + " 题"}
      </Card>
      <Message title="草稿已保存" meta="刚刚">
        可以稍后继续作答。
      </Message>
      <Message tone="success" title="答对了！">
        “只在几个示范点转一转”提示观察得不够深入。
      </Message>
      <Message tone="caution" title="还有两题未作答">
        交卷后无法修改。
      </Message>
      <Message tone="error" title="公告暂时无法更新">
        你仍可以查看收藏的内容。
      </Message>
      <ActionCard
        title="重新体验进度变化"
        subtitle="重置本页示例，不影响学习记录"
        icon="review"
        action={() => set(0)}
      />
    </div>
  );
}
