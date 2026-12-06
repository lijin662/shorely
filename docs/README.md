# 知岸（Shorely）技术文档目录

本目录存放 **知岸 · Shorely** 的系统架构、数据库建模、API 契约、AI Agent 编排以及上线执行手册，方便 12 月 20 日后直接按文档推进开发。

## 文档索引

1. **[TECH_SPEC.md](./TECH_SPEC.md)** — 系统总体架构、PostgreSQL（`pgvector`）5 大业务域数据表设计、Redis 键规范与可观测性指标。
2. **[API_AND_AGENT_DESIGN.md](./API_AND_AGENT_DESIGN.md)** — 核心 REST / SSE API 接口契约、Hearts/Streak 状态机、以及选岗/公告/申论 1v1 AI Agent 编排设计。

---

## 12 月 20 日启动执行 Checklist

### Step 0｜启动前准备（12 月 20 日前可顺手完成）
- [ ] **访谈身边 3–5 位考编朋友**：确认第一痛点（选岗筛选 / 公告拆解 / 行测刷题 / 申论批改），决定第一个上线的引流工具。
- [ ] **收集首批种子数据**：准备 2–3 份真实的公开招考公告 PDF、1 套公开行测真题（如资料分析/逻辑判断 20 题）及 2 道公开申论/综应真题与采分点。
- [ ] **准备 LLM API Key**：配置好主模型与低成本路由模型的 API Key（支持 OpenAI 兼容协议即可，如 DeepSeek / Gemini / Qwen）。

### Step 1｜本地骨架初始化（Day 1–3）
- [ ] 编写 `deploy/docker-compose.yml`（PostgreSQL `pgvector` + Redis + Prometheus + Grafana）。
- [ ] 初始化 `backend/` FastAPI 工程、SQLAlchemy 模型与 Alembic 初始迁移脚本。

### Step 2｜核心功能与商业化闭环（Day 4–10）
- [ ] 实现首个 Wedge 工具（公告拆解 / 选岗雷达）接口与缓存。
- [ ] 实现行测微关卡（Hearts 体力惰性恢复 + Streak 连胜 + AI 错题变式）。
- [ ] 实现申论 1v1 流式批改（SSE）与个人写作档案更新。
- [ ] 接入订单幂等、权益流水账本与 A/B Paywall 埋点。

### Step 3｜前端 H5、部署与内测（Day 11–14）
- [ ] 用 React + TypeScript + Tailwind 搭建 Mobile-first H5 页面并完成联调。
- [ ] 部署到云服务器并开放给考编朋友 / 小红书种子用户内测，观察 Grafana 监控与转化漏斗数据。
