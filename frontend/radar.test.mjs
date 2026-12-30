import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(6000);
  await page.goto(process.env.SHORELY_URL || "http://127.0.0.1:5198/");
  await page.getByRole("button", { name: "直接体验", exact: true }).click();
  await page.click("nav button:nth-child(4)");
  await page.locator(".listing").first().waitFor();
  const select = (label, value) => page.getByLabel(label).selectOption(value);
  await select("考试类型", "省考");
  await select("地区", "北京");
  await page
    .locator(".listing")
    .first()
    .getByText(/北京 · 省考/)
    .waitFor();
  await page.getByText("查职位", { exact: true }).click();
  await page.getByLabel("搜索岗位").fill("119910601");
  await page.getByText("纪检监察岗1", { exact: true }).waitFor();
  await page.locator("summary").first().click();
  await page
    .getByText(/人工智能/)
    .first()
    .waitFor();
  await select("地区", "");
  await select("考试类型", "国考");
  await page.getByLabel("搜索岗位").fill("100110001001");
  await page
    .getByText(/绿化管理岗位/)
    .first()
    .waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "PASS · mobile feed, filters, Beijing and national position details",
  );
} finally {
  await browser.close();
}
