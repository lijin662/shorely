import { test, after } from "node:test";
import assert from "node:assert/strict";
import { build } from "vite";
import { mkdtemp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Compile the same TSX as the application without starting a network listener.
const outDir = await mkdtemp("node_modules/.shore-card-test-");
after(() => rm(outDir, { recursive: true, force: true }));
await build({
  configFile: false,
  logLevel: "error",
  build: {
    ssr: "ui/Card.tsx",
    outDir,
    emptyOutDir: false,
    rollupOptions: { output: { entryFileNames: "entry.mjs" } },
  },
});
const { Card, Message, ActionCard, FactsCard } = await import(
  pathToFileURL(outDir + "/entry.mjs").href
);
const render = (type, props, body) =>
  renderToStaticMarkup(h(type, props, body));
test("普通卡片省略空槽位，不主动播报", () => {
  const html = render(Card, { title: "行测练习" });
  assert.match(html, /行测练习/);
  assert.doesNotMatch(html, /shore-(icon|meta|content|footer)|role="status"/);
});
test("消息包含明确的文字与状态，不依赖颜色", () => {
  for (const tone of [
    "plain",
    "info",
    "success",
    "error",
    "brand",
    "caution",
  ]) {
    const html = render(
      Message,
      { tone, title: "状态提示", meta: "刚刚" },
      "完整消息",
    );
    assert.ok(html.includes('data-tone="' + tone + '"'));
    assert.match(html, /role="status"/);
    assert.match(html, /aria-hidden="true"/);
    assert.match(html, /状态提示.*刚刚.*完整消息/);
  }
  assert.doesNotMatch(
    render(Message, { title: "正在输入", live: false }),
    /role="status"/,
  );
});
test("操作卡只有一个焦点，不在按钮内嵌另一组操作", () => {
  const html = render(ActionCard, {
    title: "开始复测",
    subtitle: "3 题",
    action: () => {},
  });
  assert.equal(html.match(/<button/g).length, 1);
  assert.doesNotMatch(html, /<a |tabindex|aria-pressed/i);
  assert.match(html, /type="button"/);
});
test("职位字段合并缺失项，转义文本，只输出 HTTPS 来源链接", () => {
  const data = {
    title: "岗位要求",
    fields: { 学历: "本科", 专业: " ", 备注: undefined, 岗位: "<示例>" },
  };
  const html = render(FactsCard, {
    ...data,
    source: "https://example.com/source",
  });
  assert.match(html, /专业、备注未提供，请核对原表/);
  assert.match(html, /&lt;示例&gt;/);
  assert.match(html, /rel="noreferrer"/);
  assert.equal(html.match(/<dd>/g).length, 2);
  assert.doesNotMatch(
    render(FactsCard, { ...data, source: "file:///example" }),
    /href=/,
  );
});
