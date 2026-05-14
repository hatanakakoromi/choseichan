"use client";

export const DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"];
export type Status = "available" | "maybe" | "unavailable";
export const STATUS_LABEL: Record<Status, string> = { available: "○", maybe: "△", unavailable: "×" };
export const STATUS_COLOR: Record<Status, string> = { available: "#10B981", maybe: "#F59E0B", unavailable: "#EF4444" };
export const STATUS_CYCLE: Status[] = ["available", "maybe", "unavailable"];
export function nextStatus(s: Status): Status { return STATUS_CYCLE[(STATUS_CYCLE.indexOf(s) + 1) % 3]; }

export function getMonths(dates: string[]): { year: number; month: number }[] {
  const map = new Map<string, { year: number; month: number }>();
  for (const d of dates) {
    const [y, m] = d.split("-").map(Number);
    const key = `${y}-${m}`;
    if (!map.has(key)) map.set(key, { year: y, month: m - 1 });
  }
  return Array.from(map.values()).sort((a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month);
}

export function buildCells(year: number, month: number): (number | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
