import test from "node:test";
import assert from "node:assert/strict";
import { initial, refresh, answer, finish, interval } from "./progress.ts";
const t = new Date(2026, 11, 10, 12).getTime();
test("体力从首次扣减开始恢复且不超过上限", () => {
  const a = answer(
    answer(initial(), 1, false, false, t),
    1,
    false,
    false,
    t + 1000,
  );
  assert.deepEqual(a.wrong, [1]);
  assert.equal(refresh(a, t + interval - 1).hearts, 3);
  assert.equal(refresh(a, t + interval).hearts, 4);
  assert.equal(refresh(a, t + interval * 10).hearts, 5);
});
test("体力耗尽仍可复习，答对移出错题", () => {
  const a = { ...initial(), hearts: 0, since: t, wrong: [2] };
  assert.deepEqual(answer(a, 2, true, false, t), a);
  assert.deepEqual(answer(a, 2, true, true, t).wrong, []);
});
test("同日只打卡一次，复习不解锁，隔日断签", () => {
  const a = finish(finish(initial(), 0, 10, t), -1, 10, t);
  assert.equal(a.done, 1);
  assert.equal(a.streak, 1);
  assert.equal(a.today, 2);
  assert.equal(finish(a, 1, 10, t + 86400000).streak, 2);
  assert.equal(finish(a, 1, 10, t + 172800000).streak, 1);
});
import { schedule, recordTransfer, dueToday } from "./progress.ts";
import { units, transfer } from "./bank.ts";
test("复测题与基础题一一对应且答案有效", () => {
  const base = units.flatMap((u) => u.qs);
  assert.equal(transfer.length, base.length);
  for (const [prompt, opts, i, why] of [...base, ...transfer]) {
    assert.ok(prompt && why && opts[i]);
    assert.equal(new Set(opts).size, 4);
  }
});
test("次日复测只保留答错的题到下一天", () => {
  const tomorrow = t + 86400000;
  const a = schedule(initial(), [15, 16], t);
  assert.deepEqual(dueToday(a, t), []);
  assert.deepEqual(dueToday(a, tomorrow), [15, 16]);
  const b = recordTransfer(
    recordTransfer(a, 15, true, tomorrow),
    16,
    false,
    tomorrow,
  );
  assert.deepEqual(dueToday(b, tomorrow), []);
  assert.deepEqual(dueToday(b, tomorrow + 86400000), [16]);
  assert.equal(b.passed, 1);
  assert.equal(b.tested, 2);
});
test("重复复测不会覆盖首次失误或扩大样本", () => {
  const first = recordTransfer(initial(), 18, false, t);
  const retry = recordTransfer(first, 18, true, t + 86400000);
  assert.equal(retry.tested, 1);
  assert.equal(retry.passed, 0);
  assert.equal(retry.first[18], false);
  assert.deepEqual(retry.due, {});
});
import { begin, seconds, report, questions } from "./exam.ts";
test("模考按开始时间计时，刷新或离开不会重置", () => {
  const e = begin(t);
  assert.equal(seconds(e, t), 720);
  assert.equal(seconds(e, t + 719999), 1);
  assert.equal(seconds(e, t + 720000), 0);
  assert.equal(seconds(e, t + 780000), 0);
  assert.equal(seconds({ ...e, end: t + 15000 }, t + 900000), 705);
});
test("模考分别统计正确、错误与未答", () => {
  const e = begin(t);
  e.answers[0] = questions[0][2];
  e.answers[1] = (questions[1][2] + 1) % 4;
  assert.deepEqual(report(e), { correct: 1, wrong: 1, empty: 8 });
});
