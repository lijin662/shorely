# Shorely 版本管理与迭代计划

统一使用 [lijin662/shorely](https://github.com/lijin662/shorely)。同一次功能变更涉及的接口、页面、数据规则和测试放在同一个 PR 中。

| 范围 | 当前入口 | 合并前验证 |
| --- | --- | --- |
| 前端 | frontend/，Vite 默认 5173，公告请求代理到 8788 | 在 frontend 下执行 npm ci、npm test、npm run build、npm run smoke（需 Chrome） |
| 公告 API | backend/server.mjs，本机 8788 | node --test backend/server.test.mjs |
| 多地区采集 | backend/collect.py，按来源写入 backend/data/ | backend/.venv/bin/python -m unittest discover -s backend |
| 数据管理 | 上海官方公告缓存 backend/announcements.json，学习记录在浏览器 | 检查来源、去重、失败回退和进度兼容性 |
| 产品与试用 | docs/PRODUCT.md、docs/PILOT.md | 更新验收场景与已知限制 |

## 日常同步

1. 开工前执行 `git fetch origin` 和 `git status -sb`。有未提交工作时先检查归属。多个会话同时开发时各用独立工作树，例如 `git worktree add -b feat/feed-import ../shorely-feed origin/main`。
2. 分支名使用 feat/、fix/、chore/ 加任务名。按功能提交，例如 `feat(api): 支持按地区筛选公告`。提交前用 `git diff --cached` 检查范围。
3. 推送任务分支，PR 写明影响模块、测试结果、数据迁移和回退方法。检查通过后合并至 main。正式发布从已验证的 main 提交打 v主版.次版.补丁 标签，记录变更和兼容性。回滚用 revert 保留历史，数据另行恢复。

## 采集与数据边界

在根目录使用 Python 3.13 创建环境，离线测试不访问采集站点。

```sh
python3.13 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python -m unittest discover -s backend
```

需要实际采集时手动执行 `backend/.venv/bin/python backend/collect.py --lists`，检查每个来源的 error 和 updatedAt。服务启动会自动更新多地区列表和岗位，运行期间请勿并发手动采集。backend/national.mjs 读取多地区快照，供公告和岗位接口使用。Git 只管理代码、结构说明、迁移脚本和合成测试样本。原始数据、运行缓存、用户记录、密钥及备份留在仓库外或忽略目录。迁移前停止写入并备份，恢复到临时目录验证条数和唯一键后再切换。

## 里程碑建议

- **v0.1.0 基线**　从干净检出完成构建，验证五关、跨日复测、公告失败提示及历史缓存。通过 CI 后再打标签。
- **v0.2.0 多地区公告**　先统一来源、来源内 ID、地区、类别、标题、发布日期、原文链接和采集时间。以来源与 ID 联合作为唯一键。重复导入不增行，单源失败保留上次成功数据。再让 API 和网页支持地区筛选，区分官方与第三方来源。
- **v0.3.0 数据运维**　增加版本化迁移、采集批次记录、异常告警和备份恢复演练。验证定时采集的故障恢复。学习进度跨端同步单独评审账号与隐私方案。
