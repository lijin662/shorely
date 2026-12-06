# 核心 API 契约与 AI Agent 编排设计

## 1. 核心 REST & SSE 接口规范

所有业务接口统一挂载在 `/api/v1` 下，使用 Bearer JWT 鉴权。

### 1.1 引流楔子（Wedge）：公告拆解与选岗雷达
* `POST /api/v1/targets/parse-announcement`
  * **功能**：上传招考公告 PDF 或粘贴文本/链接，提取考试时间、地区、科目权重与本地高频考点。
  * **缓存策略**：先对公告文本做 SHA-256 哈希，命中 Redis `cache:announcement:{hash}` 时直接返回，不重复调用 LLM。
* `POST /api/v1/targets/match-positions`
  * **功能**：根据用户专业、学历、政治面貌、目标城市与模考分数，筛选高性价比岗位并给出避坑提示。

### 1.2 行测微关卡（Duolingo 模式）
* `GET /api/v1/xingce/units`
  * **功能**：获取关卡树及用户当前解锁进度、当前 Hearts 体力值（按 `hearts_updated_at` 惰性计算恢复）与 Streak 连胜天数。
* `POST /api/v1/xingce/attempts`
  * **功能**：提交单题作答，返回正误判定、命题陷阱解析；若答错则原子扣减 Redis 中的 `hearts:user:{user_id}`（Pro 会员跳过扣减）。
* `POST /api/v1/xingce/questions/{id}/variant`
  * **功能**：错题当场复活——AI 基于原题考点即时生成 1 道同类型变式题。

### 1.3 申论 1v1 私教（Preply 模式）
* `POST /api/v1/shenlun/sessions`
  * **功能**：创建 1v1 辅导会话，校验 `user_entitlements` 免费体验次数或付费 `shenlun_credits_remaining`。
* `POST /api/v1/shenlun/sessions/{id}/turn`（**SSE 流式响应**）
  * **功能**：提交用户草稿或回复，Agent 根据当前会话 `stage`（`drafting -> guiding -> polishing -> completed`）流式输出引导追问或逐句批改。
* `GET /api/v1/shenlun/profile`
  * **功能**：获取用户的个人申论能力档案（`user_writing_profiles`）与历史高频扣分点。

### 1.4 商业化与实验埋点（Monetization）
* `GET /api/v1/billing/plans`：获取套餐列表（含 A/B 实验分组对应的 Paywall 文案与定价）。
* `POST /api/v1/billing/orders`：创建订阅/冲刺卡/加油包订单。
* `POST /api/v1/billing/webhook/{channel}`：支付回调接口，强制校验 `idempotency_key`，在单个 PostgreSQL 事务内完成订单状态更新、写入 `entitlement_ledger` 流水账本、更新 `user_entitlements` 快照并失效 Redis 缓存。
* `POST /api/v1/analytics/events`：上报漏斗事件（`paywall_viewed`, `plan_selected`, `order_created`, `paid`）。

---

## 2. AI Agent 编排与模型路由策略

为保证产品毛利与响应速度，不引入重型黑盒框架，采用 **原生异步 LLM SDK + Pydantic Structured Outputs** 自研轻量编排：

1. **模型路由（Model Routing）**：
   * **Tier 1（低成本/高速度模型）**：负责公告结构化提取、行测错题短解析、变式题生成。
   * **Tier 2（强推理模型）**：负责申论 1v1 苏格拉底式引导、采分点 Rubric 逐句诊断与能力档案总结。
2. **申论 1v1 三段式状态机**：
   * `guiding`：对比题目 `rubric` 与用户首稿，指出漏掉的材料核心点，**先不给完整范文**，而是反问引导用户自己补全 1–2 个要点。
   * `polishing`：用户补充后，逐句对比原稿与高分政务表达，给出可落地的改写建议。
   * `completed`：输出本次得分、诊断雷达（`diagnosis_report`），并异步更新 `user_writing_profiles` 长期弱项档案。
3. **成本与耗时监控**：
   * 每次 LLM 调用结束后，统一通过后台任务写入 `llm_usage_logs`（Token 数、估算人民币成本、首字延迟 TTFT 与总耗时），并在 Prometheus 暴露 `llm_cost_cny_total` 与 `llm_request_duration_seconds`。
