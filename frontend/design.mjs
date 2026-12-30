import { readFileSync, writeFileSync } from "node:fs";
const asset = (name) =>
  readFileSync(name + ".svg", "utf8").replace(/<svg[^>]*>|<\/svg>/g, "");
const box = (x, y, w, h, c = "#fff", r = 18) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const txt = (x, y, s, size = 16, c = "#252958", weight = 600) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${weight}">${s}</text>`;
const panel = (x, title, svg) =>
  `<g transform="translate(${x} 132)">${txt(0, -18, title, 18)}${box(0, 0, 380, 770, "#f7f8ff", 28)}${svg}</g>`;
const btn = (y, t) =>
  box(20, y, 340, 54, "#6353ea") + txt(142, y + 34, t, 18, "white");
const nav = (n) =>
  box(0, 696, 380, 74) +
  ["闯关", "复习", "我的"]
    .map((t, i) =>
      txt(48 + i * 126, 741, t, 16, i === n ? "#5b50e7" : "#737fa2"),
    )
    .join("");
const map =
  txt(20, 42, "知岸  Shorely", 22, "#584dea") +
  txt(247, 40, "★  0     ♥  5", 18, "#7354e8") +
  `<g transform="translate(10 64) scale(.947)" clip-path="url(#round)">${asset("coast")}</g>` +
  txt(32, 108, "第 1 单元    ·    0 / 5 关", 14, "#fff") +
  txt(32, 149, "行测启航", 28, "white") +
  txt(32, 181, "每关 3 题，练好一类题型", 14, "#fff") +
  '<path d="M190 272Q40 360 190 445T190 624" fill="none" stroke="#c7d5ff" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 18"/>' +
  ["逻辑填空", "类比推理", "数量关系", "资料分析", "逻辑判断"]
    .map((t, i) => {
      const x = [190, 115, 190, 265, 190][i],
        y = 273 + 87 * i;
      return (
        box(x - 34, y - 24, 68, 63, i ? "#b0bce6" : "#4337bc", 32) +
        box(x - 34, y - 31, 68, 63, i ? "#dae2ff" : "#7960ff", 32) +
        txt(
          x - 11,
          y + 9,
          i ? String(i + 1) : "★",
          25,
          i ? "#7481af" : "white",
        ) +
        txt(i < 2 ? x + 50 : x - 120, y + 6, t)
      );
    })
    .join("") +
  `<g transform="translate(253 337) scale(.6)">${asset("gull")}</g>` +
  nav(0);
const quiz =
  txt(22, 44, "×", 26) +
  box(60, 29, 250, 12, "#e3e8ff") +
  box(60, 29, 80, 12, "#7260ff") +
  txt(325, 42, "♥ 4", 17, "#fc5682") +
  txt(24, 98, "逻辑填空  ·  1 / 3", 15, "#6053dc") +
  txt(24, 148, "基层调研要深入一线，了解真实", 20) +
  txt(24, 181, "情况，切忌____，只在几个示范", 20) +
  txt(24, 214, "点转一转。", 20) +
  ["A    循序渐进", "B    走马观花", "C    因地制宜", "D    追根究底"]
    .map(
      (t, i) =>
        box(20, 245 + i * 71, 340, 59, ["#ffe4eb", "#daf8eb"][i]) +
        txt(40, 281 + i * 71, t),
    )
    .join("") +
  box(20, 540, 340, 112, "#eeecff") +
  txt(36, 574, "正确答案 B  ·  语境线索", 17, "#5e4bd4") +
  txt(36, 609, "“只在几个示范点转一转”强调不够深入。", 14) +
  btn(687, "继续练习");
const review =
  txt(22, 51, "复习", 25) +
  box(18, 80, 344, 226) +
  txt(36, 126, "隔天复测", 22) +
  txt(36, 167, "换一道新题，检查昨天学会了没有。", 15, "#647096") +
  btn(222, "开始复测") +
  box(18, 332, 344, 167) +
  txt(36, 375, "错题本", 22) +
  txt(36, 418, "暂无待订正的题目", 16, "#647096") +
  nav(1);
writeFileSync(
  "../docs/Shorely.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="950" viewBox="0 0 1320 950" font-family="PingFang SC, sans-serif"><defs><clipPath id="round"><rect width="380" height="162" rx="22"/></clipPath></defs>${box(0, 0, 1320, 950, "#e4e8fb", 0)}${txt(44, 57, "知岸  /  Shorely     ·     行测学习路径", 28)}${panel(44, "01    选择关卡", map)}${panel(470, "02    答题与反馈", quiz)}${panel(896, "03    隔天复测", review)}</svg>`,
);
