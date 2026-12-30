import test from "node:test";
import assert from "node:assert/strict";
import { parse, merge, query } from "./server.mjs";
const html =
  '<li><a href="/tzpgg_17408/20261225/t0035_123.html">大学招聘</a> <span class="time">2026-12-29</span></li>';
test("采用发布日期，去重并更新标题", () => {
  const rows = parse(html + html);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].published, "2026-12-29");
  const newer = parse(html.replace("大学", "学校"));
  assert.deepEqual(merge(rows, newer), newer);
});
test("拒绝异常页面和外站", () => {
  assert.throws(() => parse("维护中"));
  assert.throws(() =>
    parse(html.replace("/tzpgg", "https://example.org/tzpgg")),
  );
});
test("采集失败仍能查询历史数据并标记过期", () => {
  const snapshot = {
    items: parse(html),
    updatedAt: new Date().toISOString(),
    error: "失败",
  };
  assert.equal(query(snapshot, "大学").items.length, 1);
  assert.equal(query(snapshot, "中学").items.length, 0);
  assert.equal(query(snapshot, "").stale, true);
});
