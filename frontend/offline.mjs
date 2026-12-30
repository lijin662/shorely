import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
const script = html.match(
  /<script [^>]*src="(\/assets\/[^"]+\.js)"><\/script>/,
);
const style = html.match(/<link [^>]*href="(\/assets\/[^"]+\.css)">/);
if (!script || !style)
  throw Error("Expected one Vite entry and one stylesheet");
const js = readFileSync("dist" + script[1], "utf8").replaceAll(
  /<\/script/gi,
  "<\\/script",
);
const css = readFileSync("dist" + style[1], "utf8");
const page = html
  .replace(script[0], () => '<script type="module">' + js + "</script>")
  .replace(style[0], () => "<style>" + css + "</style>");
writeFileSync("dist/Shorely.html", page);
