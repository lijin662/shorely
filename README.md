# 考编冲刺副驾 · Kaobian Copilot

> **Duolingo-style Habit & Retention + Preply-style 1v1 AI Tutoring**  
> 面向国内考编 / 公考人群的「岗位定制 AI 冲刺副驾」——以高频微关卡留存，以 1v1 考官视角精批变现。

---

## 1. 为什么要做这个项目？（产品定位与差异化）

市面上的公考/考编产品大多停留在“标准化题库 + 泛化 AI 问答”，忽略了考编人群最真实的痛点：
1. **极度本地化与碎片化**：一地一策、一岗一考，大机构难以覆盖所有地市区的《公基》《综应》《教综》考纲与本地考情。
2. **冲刺周期极短**：从招考公告发布到笔试往往只有 20–40 天，考生需要的是“这 20 天每天练什么最提分”，而不是面对上万道题无从下手。
3. **主观题缺少 1v1 诊断**：人工批改成本高，普通 AI 只给范文，缺乏按采分点逐句批改与追问。

### 双引擎模式设计（Duolingo + Preply）

| 引擎 | 对标模式 | 对应科目 | 核心机制 | 商业角色 |
| :--- | :--- | :--- | :--- | :--- |
| **高频留存引擎** | **Duolingo** | **行测**（资料分析、逻辑判断等） | 3–5 分钟微关卡、Hearts 体力值、Streak 连续打卡、AI 错题复活卡 | 低门槛拉新、日常习惯养成、轻订阅转化 |
| **高价值变现引擎** | **Preply** | **申论 & 面试**（归纳概括、公文、试讲/结构化） | 苏格拉底式分步引导、考官采分点 Rubric 精批、课后诊断雷达与弱项档案 | 高毛利 AI 1v1 私教订阅 / 冲刺卡（未来可拓展高分学长真人 1v1 撮合抽佣） |

---

## 2. MVP 核心功能范围（3 周上线内测版）

为了在 3 周内既完成真实考友内测，又具备扎实的后端工程深度，MVP 聚焦最小高价值闭环：

1. **招考公告拆解（冷启动入口）**
   - 上传各地人社局/教育局公开招考公告 PDF 或文本，AI 自动提取考试时间、科目权重与备考倒计时。
2. **行测 · Duolingo 微关卡（聚焦 1 个高频题型起步）**
   - 以“资料分析速算 / 逻辑削弱加强”为首个关卡线，支持 `Hearts` 体力扣减、时间戳惰性恢复、`Streak` 连胜统计与 AI 错题即时变式训练。
3. **申论 · Preply 式 AI 1v1 私教（聚焦 1 个高频题型起步）**
   - 以“归纳概括 / 单一对策题”起步，支持多轮流式引导批改（SSE）：先定位漏掉的材料要点，再反问追击，最后输出逐句润色与个人扣分档案。
4. **Monetization 商业化与实验闭环**
   - **Freemium 权益体系**：免费用户每日 5 颗体力 + 每日 1 次申论基础诊断；付费解锁 **7 天冲刺卡 / 30 天上岸月卡**（无限体力 + 无限次 1v1 精批与诊断档案）。
   - **A/B Paywall 实验**：支持对不同付费墙文案与定价方案进行后端分流，追踪完整转化漏斗。

---

## 3. 系统架构（High-Traffic & Observable Backend）

前端采用轻量级 **React + TypeScript + Tailwind（Mobile-first H5）** 以便微信群内快速分发内测；**核心工程深度聚焦后端服务**：

```text
[React Mobile H5] ---> [FastAPI Gateway (Auth / Rate Limit / SSE)]
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
 [Monetization Engine]  [AI Agent Orchestrator] [Observability Stack]
 - 权益账本 (Ledger)     - 公告结构化解析        - OpenTelemetry Tracing
 - 订单与幂等回调        - Rubric 引导式批改     - Prometheus Metrics
 - Redis 体力/配额原子化 - 模型路由 & 成本统计   - Grafana Dashboards
 - A/B 实验分流埋点      - 高频考点语义缓存
        │                     │
        ▼                     ▼
  [PostgreSQL + Redis]  [LLM APIs]
```

### 核心后端工程特性
- **数据一致性与幂等性**：使用 PostgreSQL 维护订阅状态机与权益流水账本（Ledger），支付回调支持 `Idempotency-Key` 幂等防重；Redis 负责高频体力扣减、滑动窗口限流与热数据缓存。
- **AI 成本与路由控制**：结构化提取走低成本模型，深度 1v1 批改走强模型，精确统计单次批改 Token 消耗与客单毛利。
- **全链路可观测性**：集成 **OpenTelemetry** 追踪 `API -> Redis -> PostgreSQL -> LLM` 链路耗时；通过 **Prometheus + Grafana** 监控 QPS、P95/P99 延迟、错误率与付费漏斗转化。
- **高并发压测**：使用 **Locust / k6** 对关卡交卷、体力校验、权益查询与订单回调等核心接口进行并发压测并输出性能对比报告。

---

## 4. 计划项目结构

```text
kaobian-copilot/
├── backend/                  # FastAPI 核心后端
│   ├── app/
│   │   ├── api/              # 路由层（行测关卡、申论私教、商业化、实验埋点）
│   │   ├── core/             # 配置、鉴权、OpenTelemetry、Prometheus 埋点
│   │   ├── domain/           # 领域模型与状态机（Hearts, Streak, Subscription）
│   │   ├── services/         # AI Agent 编排、模型路由、Billing/Entitlement 服务
│   │   └── db/               # PostgreSQL (SQLAlchemy + Alembic) & Redis 客户端
│   └── tests/                # pytest 单元测试与集成测试
├── frontend/                 # React + TypeScript + Tailwind Mobile H5
├── deploy/                   # Docker Compose (API, Postgres, Redis, Prometheus, Grafana)
├── loadtest/                 # Locust / k6 压测脚本与报告
└── README.md
```

---

## 5. 3 周冲刺里程碑（Roadmap）

- **Week 1｜骨架与主链路**：完成 FastAPI + PostgreSQL + Redis + Docker Compose 基础环境；跑通 Duolingo 行测微关卡（Hearts + Streak）与 Preply 申论流式批改 MVP。
- **Week 2｜商业化与可观测性**：完成订阅账本、幂等支付回调、A/B Paywall 实验分流；接入 OpenTelemetry + Prometheus + Grafana 监控看板与核心 `pytest` 单元测试。
- **Week 3｜内测、压测与迭代**：部署公网测试环境邀请考编朋友内测；完成 Locust/k6 并发压测与性能优化；整理英文架构文档与数据复盘。
