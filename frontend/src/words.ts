// The words on the screens. Kids never see "overdue" or "missed".

import type { Board, Item, Kid } from "./types";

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
const COLORS = ["coral", "blue", "green", "purple", "teal", "pink"];

export function colorOf(board: Board, kid: Kid): string {
  if (kid.color && COLORS.includes(kid.color)) return kid.color;
  return COLORS[board.kids.indexOf(kid) % COLORS.length]!;
}
