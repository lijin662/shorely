# 知岸 · Shorely

> **知考情，稳上岸。**  
> **AI Wedge (选岗/公告) + Duolingo-style 行测微关卡 + Preply-style 申论 1v1 私教**

**知岸（Shorely）** 是一款面向国内考编与公考人群的原生 AI 备考产品（`Shore` 寓意上岸，`-ly` 呼应消费级教育 App 质感，谐音 *Surely*）。我们不重复造“题海战术”的轮子，而是围绕考生从**报岗决策 -> 日常刷题 -> 主观精批**的真实痛点，构建“高转化引流 + 高频留存 + 高毛利变现”的完整闭环。

---

## 1. 我们的目标（Goals）

### 产品与商业目标
1. **破局冷启动（最快获客）**：用 **「AI 选岗雷达 / 公告极速拆解」** 作为单点刚需楔子（Wedge），解决“看不懂职位表、找不到本地考点”的考前焦虑，通过小红书热点内容与考友群自然裂变获取首批种子用户。
2. **高频习惯留存（Duolingo 模式）**：把枯燥的行测拆分为 3–5 分钟微关卡，引入 **Hearts（体力值）**、**Streak（连续打卡）** 与 **AI 错题即时变式**，建立每日打开习惯。
3. **高毛利核心变现（Preply 模式）**：针对客单价最高的申论/综应主观题，提供 **苏格拉底式 AI 1v1 私教引导批改** 与 **个人能力雷达档案**（后续可扩展高分上岸学长 1v1 人工精批撮合抽佣）。
4. **可验证的商业闭环**：上线 **7 天冲刺卡 / 月卡 / 单次精批包**，并内置 A/B Paywall 实验与转化漏斗追踪，以真实考友付费数据驱动产品迭代。

### 工程与长期演进目标
1. **单人可维护的清晰架构**：采用模块化单体起步，前后端分离 + 标准 OpenAPI 契约，稳步打磨产品而非盲目堆砌微服务。
2. **数据与 AI 成本可控**：精细统计每次 LLM 调用的 Token 消耗与客单毛利，通过模型路由与 Redis 缓存压低推理成本。
3. **生产级可观测性**：从第一天起接入全链路追踪与监控看板，确保接口延迟、并发限流与支付账本清晰可控。

---

## 2. 产品三大核心模块

| 模块 | 对标模式 | 解决的核心痛点 | 商业角色 |
| :--- | :--- | :--- | :--- |
| **选岗与公告雷达** | 轻量效率工具 | 职位表几千行难筛选、各地考纲碎片化、临考不知重点 | **零门槛引流钩子 & 社交传播抓手** |
| **行测微关卡** | **Duolingo** | 整套试卷太重易放弃，缺少每日即时反馈与纠错 | **高频日活留存 & 轻订阅转化** |
| **申论 1v1 私教** | **Preply** | 普通 AI 只给范文，缺少考官视角的分步引导与弱项档案 | **高客单价变现 & 长期壁垒** |

---

## 3. 技术选型与理由

详细技术架构、数据库表结构、API 契约与执行清单见独立文档目录 **[docs/](./docs/README.md)**（含 [TECH_SPEC.md](./docs/TECH_SPEC.md) 与 [API_AND_AGENT_DESIGN.md](./docs/API_AND_AGENT_DESIGN.md)）。

* **数据库：PostgreSQL + `pgvector`**
  * 一套库同时支撑 **强事务账本（ACID）**、**半结构化考纲/采分点（`JSONB` + GIN 索引）** 以及 **真题/公告 RAG 向量检索（`pgvector`）**，避免多库同步与运维负担。
* **缓存与限流：Redis**
  * 承担 Hearts 体力原子扣减、滑动窗口防刷限流以及高频考点/公告解析结果缓存，显著降低主库压力与 LLM API 费用。
* **后端：Python + FastAPI + SQLAlchemy + Alembic**
  * 原生异步 `async/await` 极适合 **SSE 流式 1v1 批改** 与高并发外部 LLM 调用；Pydantic 自动生成 OpenAPI 契约（未来如某热点模块并发极高，可平滑拆出 Go 服务）。
* **AI 编排：原生异步 LLM SDK + Pydantic 结构化输出**
  * 拒绝黑盒重框架，自研清晰状态机与模型路由（简单提取用低成本模型，深度批改用强模型），延迟与成本完全透明。
* **前端与多端：React + TypeScript + Tailwind（Mobile-first H5 / PWA）+ Capacitor / Expo**
  * 复用现有 React/TS 栈，前期 H5 链接可在微信群零门槛传播内测；需要独立安装包时通过 Capacitor 一键打包 Android/iOS App（或平滑演进至 Expo）。
* **可观测性与部署：Docker Compose + OpenTelemetry + Prometheus + Grafana**
  * 追踪 `API -> Redis -> PostgreSQL -> LLM` 全链路耗时，实时监控 P99 延迟、Paywall 转化率与单用户毛利。

---

## 4. 项目结构规划

```text
kaobian-copilot/
├── backend/                  # FastAPI 核心后端
│   ├── app/
│   │   ├── api/              # 路由层（选岗公告、行测关卡、申论私教、商业化、埋点）
│   │   ├── core/             # 配置、鉴权、OpenTelemetry、Prometheus 指标
│   │   ├── domain/           # 领域状态机（Hearts, Streak, Subscription）
│   │   ├── services/         # AI Agent 编排、模型路由、Billing/Entitlement 服务
│   │   └── db/               # PostgreSQL (SQLAlchemy + Alembic) & Redis 客户端
│   └── tests/                # pytest 单元测试与集成测试
├── frontend/                 # React + TypeScript + Tailwind (Mobile H5 / App)
├── deploy/                   # Docker Compose (API, Postgres pgvector, Redis, Grafana)
├── docs/                     # 技术与架构文档
│   └── TECH_SPEC.md          # 系统架构与 PostgreSQL 数据库设计
└── README.md
```

---

## 5. 阶段路线图（Roadmap）

- **Phase 1｜访谈与底座搭建**：访谈身边考编朋友确定第一痛点（选岗/公告/行测/申论）；搭建 Docker Compose（PostgreSQL `pgvector` + Redis）与 FastAPI 核心骨架及数据表迁移。
- **Phase 2｜单点钩子 + 核心闭环**：上线首个引流工具（公告拆解/选岗雷达）+ 行测微关卡（Hearts/Streak）+ 申论 1v1 流式批改 MVP。
- **Phase 3｜商业化、监控与内测**：接入订阅权益账本、幂等订单与 A/B Paywall 实验；完善 OpenTelemetry + Grafana 看板，开放给考编朋友与小红书种子用户真实使用与迭代。
