// The words on the screens. Kids never see "overdue" or "missed".

import type { Board, Chore, Item, Kid, Schedule } from "./types";

const DAY = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const daysFrom = (today: string, day: string) => Math.round((at(day) - at(today)) / DAY);

export const show = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(at(day)).toLocaleDateString(undefined, { timeZone: "UTC", ...options });

export const points = (n: number) => `${n} point${n === 1 ? "" : "s"}`;

export function list(names: string[], word = "and"): string {
  const last = names[names.length - 1] ?? "";
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} ${word} ${last}` : last;
}

export const nameOf = (board: Board, id: number | null) =>
  board.kids.find((kid) => kid.id === id)?.name ?? "";

export const namesOf = (board: Board, ids: number[]) =>
  list(ids.map((id) => nameOf(board, id)).filter(Boolean));

/** Why there's nothing to approve when a parent marks a chore done. */
export const approvedByYou = (names: string, n: number, each = "") =>
  `Done and approved, because you're a parent. +${n}${each} for ${names}`;

/** When something is due, or nothing if that's today. */
export function when(item: Item, today: string, parent = false): string {
  if (item.timing === "redo") return parent ? "sent back" : "";
  if (!item.due) return parent ? "any time" : "";
  const days = daysFrom(today, item.due);
  const weekday = show(item.due, { weekday: "long" });
  if (days === 0) return parent ? "today" : "";
  if (days === 1) return "due tomorrow";
  if (days > 1)
    return `due ${days < 7 ? weekday : show(item.due, { day: "numeric", month: "short" })}`;
  if (parent) return days === -1 ? "1 day overdue" : `${-days} days overdue`;
  if (days === -1) return "from yesterday";
  return `from ${days > -7 ? weekday : show(item.due, { day: "numeric", month: "short" })}`;
}

// A kid's colour goes with their place in the family until one is chosen for them.
export const COLORS = ["coral", "blue", "green", "purple", "teal", "pink"];

export function colorOf(board: Board, kid: Kid): string {
  if (kid.color && COLORS.includes(kid.color)) return kid.color;
  return COLORS[board.kids.indexOf(kid) % COLORS.length]!;
}

// Chores in plain words.

export const DAYS = Array.from({ length: 7 }, (_, i) =>
  show(`2024-01-0${i + 1}`, { weekday: "long" }),
);
export const NTH: Record<string, string> = {
  1: "first",
  2: "second",
  3: "third",
  4: "fourth",
  [-1]: "last",
};

export const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
const every = (n: number, unit: string) => `every ${n === 1 ? unit : `${n} ${unit}s`}`;

export function schedule(s: Schedule): string {
  const date = (day: string) => show(day, { weekday: "long", day: "numeric", month: "long" });
  const until = s.until ? `, until ${date(s.until)}` : "";
  if (s.kind === "once") return `once, on ${date(s.start)}`;
  if (s.kind === "after") return `${days(s.gap ?? 1)} after it was last done${until}`;
  if (s.kind === "anytime") {
    if (s.gap === null) return "any time, once";
    return s.gap ? `any time, then again after ${days(s.gap)}` : "any time, as often as they like";
  }
  if (s.unit === "day") return every(s.every, "day") + until;
  if (s.unit === "week") {
    if (s.weekdays.length === 7 && s.every === 1) return `every day${until}`;
    const on = list(s.weekdays.map((d) => DAYS[d]!));
    return `every ${s.every > 1 ? `${s.every} weeks on ` : ""}${on}${until}`;
  }
  const day =
    s.month_day === -1
      ? "the last day"
      : s.month_day
        ? `day ${s.month_day}${s.month_day > 28 ? " (or the last day of shorter months)" : ""}`
        : `the ${NTH[String(s.nth)]} ${DAYS[s.nth_weekday ?? 0]}`;
  return `${every(s.every, "month")} on ${day}${until}`;
}

export function whose(who: Chore["who"], names: string[]): string {
  if (!names.length) return "Nobody";
  if (who === "anyone")
    return names.length > 1 ? `Whoever is first: ${list(names, "or")}` : names[0]!;
  if (who === "turns" && names.length > 1) return `${list(names)} take turns`;
  if (who === "together" && names.length > 1) return `${list(names)} can do it together`;
  return names.length > 1 ? `${list(names)} each do it` : `${names[0]} does it`;
}
