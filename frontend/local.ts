import { useEffect, useState } from "react";

export const keys = [
  "shorely.v2",
  "shorely.plan",
  "shorely.essay",
  "shorely.exam",
  "shorely.saved.notices.v1",
  "shorely.reminder",
];
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    window.dispatchEvent(new Event("shorely-error"));
    return false;
  }
}
export function useSaved<T>(name: string, initial: T) {
  const [value, set] = useState<T>(() => read(name, initial));
  const [persisted, mark] = useState(true);
  useEffect(() => {
    mark(write(name, value));
  }, [name, value]);
  return [value, set, persisted] as const;
}
export const exams = [
  "国家公务员考试",
  "地方公务员考试",
  "事业单位招聘",
  "暂时还没决定",
];
export type Plan = { exam: string; minutes: number };
export const defaults: Plan = { exam: exams[3], minutes: 5 };
export function exportData() {
  const data = Object.fromEntries(keys.map((k) => [k, read(k, null)]));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ version: 1, exported: new Date(), data }, null, 2)],
      { type: "application/json" },
    ),
  );
  a.download = "知岸学习记录.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
