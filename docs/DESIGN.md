# 知岸 · 移动端产品设计 D01

[打开 Figma 产品目录](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-387) · [从目录播放原型](https://www.figma.com/proto/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-387&starting-point-node-id=4%3A387) · [对应代码基线](https://github.com/lijin662/shorely/commit/704fe34)

Figma 保存版本为 `2438567862953837358`，名称为「D01 · 知岸产品全景与移动端交互原型」。D01 是设计修订号，与 Git 发布标签分开管理。前期三屏 SVG 仅作草图留档。

## 画板索引

| 编号 | 入口 | 页面及用途 | 范围 |
| --- | --- | --- | --- |
| 01–05 | [行测闯关](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=2-2) | 地图、单选、答错、答对、结算 | 对照已有学习功能 |
| 06–10 | [复习与档案](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=3-5) | 复测、错题、空状态、个人进度、薄弱项 | 对照已有功能，部分布局为拆页建议 |
| 11–13 | [公告及收藏](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=3-255) | 上海公告示例、收藏、服务异常 | 单地区场景，多地区入口见 36 |
| 14–15 | [个性化选岗](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=3-407) | 条件与资格核对 | 规划，岗位仅为虚构示例 |
| 16–20 | [首次使用](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-5) | 首屏、目标、时长、计划、提醒 | 规划 |
| 21–25、32 | [申论微练习](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-114) | 材料、作答、引导、补写和对照 | 规划，反馈为示例 |
| 26–28、31 | [限时训练](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-190) | 开始、计时、答题卡、结果报告 | 规划 |
| 29–30、35 | [账号与设置](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-264) | 登录、偏好、数据清除确认 | 规划，原型不采集或删除数据 |
| 33–34 | [状态提示](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=4-316) | 体力耗尽、退出确认 | 已有逻辑的视觉方案 |
| 36–40 | [全国公告与职位检索](https://www.figma.com/design/VZ4yW78SlSBOaZuLUDmHO5/Shorely?node-id=5-9) | 地区、考试类型、查询、展开、无结果 | 功能对照，示例数据不代表岗位或报名资格 |

## 原型验收

- 目录外共有 40 个 390 × 844 画板。通过 Figma 原型 API 回读了 215 个点击跳转目标，目录可达全部画板。点击目标数包含导航图标和标题，不能作为业务流程数。
- 从闯关进入第一个节点，选择 A 查看错误反馈，继续后选择 B 查看正确反馈，进入结算。点击「查看订正结果」进入空状态。
- 从查职位进入多地区公告，点地区进入筛选示例，点查职位后展开条件。点击搜索框可演示无结果及清除条件。
- 原型用固定示例说明导航，未实现真实输入、计时、筛选、账户请求或评分。学习规则和数据行为以代码测试为准。设计显示的体验改进需在实现后单独验收。

## 交接约定

保留画板编号和节点链接。新一轮设计另存命名版本 D02，并在此记录变更、对应提交与验收路径。发布和分支统一遵循 [VERSIONING.md](VERSIONING.md)。产品说明见 [PRODUCT.md](PRODUCT.md)，试用方案见 [PILOT.md](PILOT.md)。
