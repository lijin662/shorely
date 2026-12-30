export const interval = 30 * 60 * 1000;
export function initial() {
  return {
    hearts: 5,
    since: 0,
    day: 0,
    streak: 0,
    done: 0,
    xp: 0,
    today: 0,
    due: {} as Record<number, number>,
    first: {} as Record<number, boolean>,
    tested: 0,
    passed: 0,
    wrong: [] as number[],
  };
}
export type Stats = ReturnType<typeof initial>;
export function dayOf(time: number) {
  const d = new Date(time);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export function refresh(s: Stats, time: number) {
  const n = Math.max(0, Math.floor((time - s.since) / interval));
  const delta = dayOf(time) - s.day;
  return {
    ...s,
    hearts: Math.min(5, s.hearts + n),
    since: s.since + n * interval,
    streak: delta > 1 ? 0 : s.streak,
    today: delta > 0 ? 0 : s.today,
  };
}
export function answer(
  s: Stats,
  id: number,
  correct: boolean,
  review: boolean,
  time: number,
) {
  const a = refresh(s, time);
  if (!review && !a.hearts) return a;
  const cost = !correct && !review;
  const wrong = a.wrong.filter((i) => i !== id);
  if (!correct) wrong.push(id);
  return {
    ...a,
    wrong,
    hearts: a.hearts - Number(cost),
    since: cost && a.hearts === 5 ? time : a.since,
  };
}
export function finish(s: Stats, unit: number, points: number, time: number) {
  const a = refresh(s, time);
  const day = dayOf(time);
  return {
    ...a,
    day,
    streak: a.streak + Number(a.day !== day),
    today: a.today + 1,
    xp: a.xp + points,
    done: a.done + Number(unit === a.done),
  };
}

export function schedule(s: Stats, ids: number[], time: number) {
  const due = { ...s.due };
  for (const id of ids) due[id] ??= dayOf(time) + 1;
  return { ...s, due };
}
export function recordTransfer(
  s: Stats,
  id: number,
  correct: boolean,
  time: number,
) {
  const due = { ...s.due };
  const seen = id in s.first;
  delete due[id];
  if (!correct) due[id] = dayOf(time) + 1;
  return {
    ...s,
    due,
    first: seen ? s.first : { ...s.first, [id]: correct },
    tested: s.tested + Number(!seen),
    passed: s.passed + Number(!seen && correct),
  };
}
export function dueToday(s: Stats, time: number) {
  return Object.keys(s.due)
    .map(Number)
    .filter((id) => s.due[id] <= dayOf(time));
}
