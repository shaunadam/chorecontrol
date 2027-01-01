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

/** Do something, then say so. Resolves to whether it worked. */
export type Act = (
  command: string,
  data: Record<string, unknown>,
  say: string,
  after?: After,
) => Promise<boolean>;

export interface After {
  /** Buttons offered beside the message. */
  offer?: { label: string; run: (result: { turn?: number }) => void }[];
  /** Said instead once the board has changed. */
  then?: () => string | null;
}
