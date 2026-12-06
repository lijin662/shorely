# 知岸（Shorely）技术架构与数据库设计文档

## 1. 系统总体架构

采用 **前后端分离 + 模块化单体（Modular Monolith）** 架构，兼顾早期开发速度与后续演进弹性：

```text
[React Mobile H5 / Capacitor App]
               │  (HTTPS / SSE Streaming)
               ▼
     [FastAPI API Gateway]
     ├─ 鉴权 & 滑动窗口限流 (Redis)
     ├─ OpenTelemetry 全链路追踪
     └─ Prometheus 指标暴露 (/metrics)
               │
   ┌───────────┼───────────┬───────────┐
   ▼           ▼           ▼           ▼
[Wedge 雷达] [行测引擎] [申论 1v1]  [商业化引擎]
公告/选岗    Hearts/    多轮引导    订单/幂等回调
结构化提取   Streak     Rubric 批改 权益流水账本
   │           │           │           │
   └───────────┴─────┬─────┴───────────┘
                     ▼
      [PostgreSQL (+ pgvector)]  <--->  [Redis]
                     │
                     ▼
        [LLM Router & Providers]
```

---

## 2. PostgreSQL 核心数据库设计（5 大业务域）

统一使用 **PostgreSQL 16+（启用 `pgvector` 扩展）**，以 `UUID` 作为主键，时间字段统一使用 `TIMESTAMPTZ`。

### 域 A：用户与备考目标（`users`, `exam_targets`, `user_stats`）

| 表名 | 核心字段 | 说明 |
| :--- | :--- | :--- |
| `users` | `id (PK)`, `phone`, `email`, `nickname`, `avatar_url`, `created_at` | 基础用户表 |
| `exam_targets` | `id (PK)`, `user_id (FK)`, `exam_type`, `region`, `exam_date`, `announcement_raw`, `parsed_syllabus (JSONB)`, `embedding (vector)` | 用户目标岗位、公告原文及解析后的考纲权重 |
| `user_stats` | `user_id (PK, FK)`, `current_streak`, `longest_streak`, `last_active_date`, `hearts_count`, `hearts_updated_at` | 连胜天数与 Duolingo 式体力值（基于时间戳惰性恢复） |

### 域 B：行测微关卡（`xingce_units`, `xingce_questions`, `user_attempts`）

| 表名 | 核心字段 | 说明 |
| :--- | :--- | :--- |
| `xingce_units` | `id (PK)`, `category`, `title`, `order_index`, `unlock_condition (JSONB)` | 行测关卡树（资料分析/判断推理等） |
| `xingce_questions` | `id (PK)`, `unit_id (FK)`, `stem`, `options (JSONB)`, `correct_option`, `trap_analysis`, `embedding (vector)` | 题目、命题陷阱解析及相似题检索向量 |
| `user_attempts` | `id (PK)`, `user_id (FK)`, `question_id (FK)`, `selected_option`, `is_correct`, `time_spent_ms`, `ai_feedback`, `created_at` | 单题作答流水与耗时记录 |

### 域 C：申论 1v1 私教（`shenlun_topics`, `tutor_sessions`, `tutor_messages`, `user_writing_profiles`）

| 表名 | 核心字段 | 说明 |
| :--- | :--- | :--- |
| `shenlun_topics` | `id (PK)`, `region`, `year`, `question_type`, `materials (TEXT)`, `rubric (JSONB)` | 申论/综应题目、给定材料及采分点 Rubric |
| `tutor_sessions` | `id (PK)`, `user_id (FK)`, `topic_id (FK)`, `stage`, `final_score`, `diagnosis_report (JSONB)`, `created_at` | Preply 式 1v1 辅导会话（`drafting -> guiding -> polishing -> completed`） |
| `tutor_messages` | `id (PK)`, `session_id (FK)`, `role`, `content`, `created_at` | 多轮对话历史（`user` / `ai_tutor` / `human_tutor`） |
| `user_writing_profiles` | `user_id (PK, FK)`, `weak_points (JSONB)`, `avg_score`, `updated_at` | 个人申论能力档案与高频扣分点 |

### 域 D：商业化与权益账本（`plans`, `orders`, `entitlement_ledger`, `user_entitlements`）

| 表名 | 核心字段 | 说明 |
| :--- | :--- | :--- |
| `plans` | `id (PK)`, `code (UNIQUE)`, `name`, `price_cents`, `duration_days`, `quota_amount`, `is_active` | 套餐配置（如 `sprint_7d`, `pro_monthly`, `shenlun_pack_5`） |
| `orders` | `id (PK)`, `user_id (FK)`, `plan_id (FK)`, `amount_cents`, `status`, `channel`, `idempotency_key (UNIQUE)`, `paid_at`, `created_at` | 订单主表，通过 `idempotency_key` 保证支付回调幂等 |
| `entitlement_ledger` | `id (PK)`, `user_id (FK)`, `order_id (FK)`, `change_type`, `feature_key`, `delta`, `created_at` | 权益流水账本（只增不改，便于财务对账与问题回溯） |
| `user_entitlements` | `user_id (PK, FK)`, `pro_expires_at`, `shenlun_credits_remaining`, `updated_at` | 当前有效权益快照（与 Redis 缓存同步） |

### 域 E：AI 成本与产品实验（`llm_usage_logs`, `funnel_events`）

| 表名 | 核心字段 | 说明 |
| :--- | :--- | :--- |
| `llm_usage_logs` | `id (PK)`, `user_id (FK)`, `session_id`, `model_name`, `prompt_tokens`, `completion_tokens`, `cost_cny`, `latency_ms`, `created_at` | 精确追踪每次 AI 调用成本与延迟 |
| `funnel_events` | `id (PK)`, `user_id`, `experiment_group`, `event_name`, `properties (JSONB)`, `created_at` | A/B 实验分组与转化漏斗埋点 |

---

## 3. Redis 键设计规范

* `hearts:user:{user_id}`：用户当前体力缓存（Hash，含 `count` 与 `updated_at`）。
* `ratelimit:{route}:{user_id}`：滑动窗口限流计数（ZSET / Lua 原子脚本）。
* `cache:announcement:{hash}`：同一份公开招考公告的 AI 解析结果缓存（TTL 7 天），避免重复消费 LLM Token。
* `entitlement:user:{user_id}`：用户会员与配额快照缓存（TTL 10 分钟，订单支付成功时主动失效更新）。
