// What the server sends. See core/views.py.

export type Timing = "redo" | "anytime" | "early" | "today" | "late";

export interface Key {
  chore_id: number;
  period: string;
  slot: number;
}

export interface Item extends Key {
  name: string;
  description: string;
  icon: string | null;
  who: "each" | "anyone" | "turns" | "together";
  kids: number[];
  doers: number[];
  points: number;
  needs_approval: boolean;
  timing: Timing;
  due: string | null;
  note: string | null;
  bonus: boolean;
}

export interface Turn extends Key {
  turn_id: number;
  name: string;
  icon: string | null;
  who: Item["who"];
  kids: number[];
  points: number;
  state: "waiting" | "approved";
  done_on: string | null;
  /** Kids who could still say they did it, or helped. */
  could_join: number[];
}

export interface Reward {
  id: number;
  name: string;
  description: string;
  icon: string | null;
  cost: number;
}

export interface Kid {
  id: number;
  name: string;
  color: string | null;
  points: number;
  on_the_way: number;
  goal: { id: number; name: string; cost: number } | null;
  finished: number;
  total: number;
  todo: Item[];
  early: Item[];
  bonus: Item[];
  done: Turn[];
  rewards: Record<string, { state: "ready" | "asked" | "gone" | "resting" | "short"; why: string }>;
  thanks: { words: string; name: string }[];
}

export interface Ask {
  redemption_id: number;
  kid_id: number;
  name: string;
  cost: number;
  left: number;
}

export interface Board {
  today: string;
  holiday: boolean;
  kids: Kid[];
  up_for_grabs: Item[];
  can_join: Turn[];
  rewards: Reward[];
  // Parents only
  chores_to_check?: Turn[];
  rewards_to_ok?: Ask[];
  slipped?: { name: string; kid_id: number | null; due: string | null }[];
  coming_up?: { due: string; name: string; who: Item["who"]; kids: number[] }[];
}

export interface Me {
  role: "parent" | "kid" | "screen" | "system";
  member_id: number | null;
}

export interface Update {
  online: boolean;
  stopped: boolean;
  screens: string;
  me: Me | null;
  board: Board | null;
}

export interface Connection {
  addEventListener(type: "ready" | "disconnected", fn: () => void): void;
  removeEventListener(type: "ready" | "disconnected", fn: () => void): void;
  subscribeMessage<T>(
    fn: (message: T) => void,
    message: { type: string },
    options: { resubscribe: boolean },
  ): Promise<() => Promise<void>>;
  sendMessagePromise<T>(message: { type: string; [key: string]: unknown }): Promise<T>;
  ping(): Promise<void>;
  reconnect(force: boolean): void;
}

export interface Hass {
  connection: Connection;
  themes?: { darkMode?: boolean };
  dockedSidebar?: string;
}

/** See Schedule in core/schedule.py. Monday is 0, and -1 means last. */
export interface Schedule {
  kind: "once" | "repeat" | "after" | "anytime";
  start: string;
  until: string | null;
  unit: "day" | "week" | "month";
  every: number;
  weekdays: number[];
  month_day: number | null;
  nth: number | null;
  nth_weekday: number | null;
  gap: number | null;
  early: number;
  late: number | null;
}

export interface Chore {
  id: number;
  name: string;
  description: string;
  icon: string | null;
  who: Item["who"];
  kids: number[];
  schedule: Schedule;
  points: number;
  needs_approval: boolean;
  auto_approve_days: number | null;
  bonus: boolean;
  archived: boolean;
  paused: boolean;
  finished: boolean;
}

export interface FullReward extends Reward {
  cooldown_days: number;
  max_per_kid: number | null;
  max_total: number | null;
  needs_approval: boolean;
  archived: boolean;
}

export interface Member {
  id: number;
  name: string;
  role: "parent" | "kid";
  color: string | null;
  ha_user_id: string | null;
  /** A phone's id, "off", or nothing for every phone they have. */
  notify: string | null;
  points: number;
  archived: boolean;
}

/** Everything a parent can change. */
export interface Household {
  members: Member[];
  chores: Chore[];
  rewards: FullReward[];
  holidays: { id: number; first: string; last: string }[];
  screens: string[];
  logins: { id: string; name: string | null }[];
  /** Phones with the Home Assistant app, and whose login each one uses. */
  phones: { id: string; name: string; login: string }[];
  /** When the daily reminder is, such as "17:30". */
  reminder: string | null;
}

export interface Entry {
  id: number;
  day: string;
  kind: "chore" | "reward" | "refund" | "adjust" | "start";
  name: string | null;
  delta: number;
  total: number;
  by: string | null;
}

/** Ask for something without changing anything. */
export type Read = <T>(command: string, data?: Record<string, unknown>) => Promise<T>;

/** Do something, then say so. Resolves to whether it worked. */
export type Act = (
  command: string,
  data: Record<string, unknown>,
  say: string,
  after?: After,
) => Promise<boolean>;

/** What an action gives back: its number, or the number of what was saved. */
export type Result = { action?: number; turn?: number } | number | null;

export interface After {
  /** Buttons offered beside the message. */
  offer?: { label: string; run: (result: Result) => void }[];
  /** Said instead once the board has changed. */
  then?: () => string | null;
}
