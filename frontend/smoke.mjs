import assert from "node:assert/strict";
import { createServer } from "vite";
import { units, transfer } from "./bank.ts";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const server = await createServer({
  server: { host: "127.0.0.1", port: 5197 },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const now = new Date(2026, 11, 10, 12);
  await page.clock.setFixedTime(now);
  await page.goto(server.resolvedUrls.local[0]);
  const submit = async (i) => {
    await page.locator(".option").nth(i).click();
    await page.click(".cta");
  };
  const respond = async (i) => {
    await submit(i);
    await page.click(".cta");
  };
  const home = async () => {
    await page.getByText("返回学习地图").click();
  };
  await page.getByText("直接体验").click();
  await page.click(".current");
  await submit(0);
  await page.reload();
  await page.getByText(/正确答案 B/).waitFor();
  await page.click(".cta");
  for (const i of [2, 0, 1]) await respond(i);
  await page.getByText(/首次答对 2/).waitFor();
  await home();
  await page.reload();
  await page.waitForSelector(".done");
  assert.equal(await page.locator("header span").last().innerText(), "4");
  await page.clock.setFixedTime(new Date(+now + 86400000));
  await page.reload();
  await page.getByText(/隔天复测/).click();
  for (const q of transfer.slice(0, 3)) await respond(q[2]);
  await home();
  await page.click("nav button:has-text('我的')");
  await page.getByText(/复测首次答对 3 \/ 3/).waitFor();
  await page.click("nav button:first-child");
  for (const unit of units.slice(1)) {
    await page.click(".current");
    for (const q of unit.qs) await respond((q[2] + 1) % 4);
    for (const q of unit.qs) await respond(q[2]);
    await home();
    if ((await page.locator("header span").last().innerText()) === "0") {
      await page.clock.setFixedTime(
        new Date(+now + 86400000 * unitIndex(unit)),
      );
      await page.reload();
    }
  }
  function unitIndex(u) {
    return units.indexOf(u) + 2;
  }
  await page.waitForSelector(".done:nth-of-type(5)");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.click("nav button:nth-child(2)");
  await page
    .getByText(/暂无错题/)
    .first()
    .waitFor();
  await page.route("**/api/v1/targets/announcements", (route) =>
    route.fulfill({ status: 503, json: { items: [] } }),
  );
  await page.click("nav button:nth-child(4)");
  await page.getByText(/暂时无法更新公告/).waitFor();
  await page.unroute("**/api/v1/targets/announcements");
  await page.route("**/api/v1/targets/announcements", (route) =>
    route.fulfill({
      json: {
        updatedAt: now.toISOString(),
        stale: true,
        items: [
          {
            title: "测试大学公告",
            published: "2026-12-10",
            url: "https://rsj.sh.gov.cn/tzpgg_17408/20261210/test.html",
            id: "test",
          },
        ],
      },
    }),
  );
  await page.getByText("刷新列表").click();
  await page.getByText(/缓存可能已过期/).waitFor();
  await page.fill("input", "医院");
  await page.getByText(/没有符合条件/).waitFor();
  await page.fill("input", "大学");
  await page.click(".listing button");
  await page.reload();
  await page.click("nav button:nth-child(4)");
  await page.getByText("已收藏 1").click();
  await page.getByText(/测试大学公告/).waitFor();
  await page.click(".listing button");
  await page.getByText(/还没有收藏/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS · resume, correction, transfer, energy, all five units, announcements",
  );
} finally {
  await browser?.close();
  await server.close();
}
