import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5214 },
});
await server.listen();
const url = server.resolvedUrls.local[0];
let b;
try {
  b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const see = async (s) => p.getByText(s, { exact: true }).first().waitFor();
  const hit = async (s) => p.getByText(s, { exact: true }).first().click();
  const shot = async (name) => {
    assert(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      name,
    );
    if (process.env.CAPTURE)
      await p.screenshot({
        path: process.env.CAPTURE + "/" + name + ".png",
        fullPage: true,
      });
  };
  const back = () => p.click(".crumb button");
  await p.goto(url);
  await see("制定我的计划");
  await shot("welcome");
  await hit("制定我的计划");
  await p.locator(".menu-row").nth(1).click();
  await hit("下一步");
  await p.locator(".tile").nth(1).click();
  await hit("生成学习计划");
  await shot("plan");
  await hit("开始第一关");
  await p.getByLabel("退出").click();
  await hit("退出本轮");
  await shot("home");
  await hit("申论微练习");
  await hit("阅读材料");
  await hit("开始作答");
  await p.fill("textarea", "社区延时服务");
  await shot("draft");
  await p.reload();
  await hit("申论微练习");
  assert.equal(await p.locator("textarea").inputValue(), "社区延时服务");
  await hit("提交并获取提示");
  await hit("补充作答");
  await p.fill(
    "textarea",
    "社区延时服务，增设纸质公告栏，安排志愿者上门代办。",
  );
  await hit("查看要点对照");
  await hit("完成练习");
  await hit("限时训练");
  await hit("开始计时");
  await p.locator(".menu-row").nth(1).click();
  await hit("下一题");
  await p.reload();
  await hit("限时训练");
  await p.getByText(/第 2 \/ 10/).waitFor();
  await hit("查看答题卡");
  await shot("exam");
  await hit("确认交卷");
  await see("模考报告");
  await shot("result");
  await p.locator(".menu-row").first().click();
  await see("正确答案 B");
  await back();
  await back();
  await p.click("nav button:nth-child(2)");
  await shot("review");
  await p.click("nav button:nth-child(3)");
  await hit("设置与隐私 ›");
  await hit("学习提醒");
  await hit("暂时跳过");
  await hit("清除本机学习记录");
  await hit("取消，保留记录");
  const download = p.waitForEvent("download");
  await hit("导出学习记录");
  assert.equal((await download).suggestedFilename(), "知岸学习记录.json");
  await back();
  await p.route("**/api/v1/targets/positions?*", (r) =>
    r.fulfill({
      json: {
        total: 1,
        items: [
          {
            name: "测试岗位",
            unit: "示例单位",
            major: "计算机科学",
            region: "北京",
            url: "https://example.com",
            code: "01",
          },
        ],
      },
    }),
  );
  await p.click("nav button:nth-child(4)");
  await hit("选岗雷达");
  await p.fill("input", "计算机");
  await hit("查看匹配结果");
  await p.locator(".shore-card.action").first().click();
  await see("需要核对的条件");
  await shot("job");
  await p.goto(url + "#cards");
  await p.reload();
  await see("卡片与消息");
  await shot("cards");
  for (let i = 0; i < 3; i++) await hit("模拟完成一题");
  await see("今日目标已完成");
  await p.setViewportSize({ width: 320, height: 720 });
  await shot("cards-small");
  await p.goto(url);
  await p.reload();
  await p.click("nav button:nth-child(3)");
  await hit("设置与隐私 ›");
  await hit("清除本机学习记录");
  await hit("确认清除本机记录");
  await see("直接体验");
  await hit("直接体验");
  await p.clock.setFixedTime(new Date(2026, 11, 10, 12));
  await hit("限时训练");
  await hit("开始计时");
  await p.clock.setFixedTime(new Date(2026, 11, 10, 12, 12));
  await see("模考报告");
  await p.getByText(/未答 10 题/).waitFor();
  await back();
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("quota");
    };
  });
  await hit("申论微练习");
  await hit("阅读材料");
  await hit("开始作答");
  await p.fill("textarea", "无法保存测试");
  await see("未能保存草稿");
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("dist/Shorely.html").href);
  await hit("直接体验");
  await p.click(".current");
  await p.locator(".option").first().click();
  await hit("提交答案");
  await p.reload();
  await p.getByText(/正确答案 B/).waitFor();
  await shot("offline");
  assert.deepEqual(errors, []);
  console.log(
    "PASS · onboarding, writing, timed exam, settings, export, radar, gallery, local reset",
  );
} finally {
  await b?.close();
  await server.close();
}
