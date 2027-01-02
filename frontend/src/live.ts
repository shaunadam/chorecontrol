// Keeps the board up to date for as long as the page is open.
//
// A wall screen is never touched, so it has to recover by itself from Wi-Fi drops,
// Home Assistant restarts and updates. Home Assistant's own automatic resubscribing
// gives up if ChoreControl isn't ready the moment the connection is, so we do it here.

import type { Connection, Update } from "./types";

const CHECK_EVERY = 30_000;
const CHECK_WITHIN = 10_000;
const RELOADED = "chorecontrol-screens";

export type Status = "starting" | "online" | "offline" | "stranger";

const mine = new URL(import.meta.url).searchParams.get("v");

export class Live {
  private attempt = 0;
  private stop?: () => Promise<void>;
  private retry?: number;
  private checking?: number;
  private wait = 1000;

  constructor(
    private connection: Connection,
    private changed: (status: Status, update?: Update) => void,
  ) {
    connection.addEventListener("ready", this.connect);
    connection.addEventListener("disconnected", this.lost);
    this.checking = window.setInterval(this.check, CHECK_EVERY);
    void this.connect();
  }

  close(): void {
    this.attempt++;
    clearTimeout(this.retry);
    clearInterval(this.checking);
    this.connection.removeEventListener("ready", this.connect);
    this.connection.removeEventListener("disconnected", this.lost);
    void this.stop?.().catch(() => {});
  }

  private connect = async (): Promise<void> => {
    const attempt = ++this.attempt;
    clearTimeout(this.retry);
    void this.stop?.().catch(() => {});
    this.stop = undefined;
    try {
      const stop = await this.connection.subscribeMessage<Update>(
        (update) => attempt === this.attempt && this.receive(update),
        { type: "chorecontrol/subscribe" },
        { resubscribe: false },
      );
      if (attempt !== this.attempt) void stop().catch(() => {});
      else this.stop = stop;
    } catch (err) {
      if (attempt !== this.attempt) return;
      const stranger = (err as { code?: string })?.code === "not_allowed";
      this.changed(stranger ? "stranger" : "offline");
      this.again(stranger ? 30_000 : undefined);
    }
  };

  private again(wait?: number): void {
    clearTimeout(this.retry);
    this.retry = window.setTimeout(this.connect, wait ?? this.wait);
    if (!wait) this.wait = Math.min(this.wait * 2, 15_000);
  }

  private receive(update: Update): void {
    if (update.stopped) {
      this.changed("offline");
      this.again();
      return;
    }
    this.wait = 1000;
    if (mine && update.screens !== mine && sessionStorage.getItem(RELOADED) !== update.screens) {
      // ChoreControl was updated. Try each version once, so this can't go round in circles.
      sessionStorage.setItem(RELOADED, update.screens);
      location.reload();
      return;
    }
    if (!update.me) {
      this.changed("stranger");
      return;
    }
    this.changed(update.online ? "online" : "offline", update);
  }

  private lost = (): void => this.changed("offline");

  /** Notice a connection that died without saying so. */
  private check = async (): Promise<void> => {
    if (document.hidden) return;
    const late = new Promise((_, no) => setTimeout(no, CHECK_WITHIN));
    try {
      await Promise.race([this.connection.ping(), late]);
    } catch {
      this.lost();
      this.connection.reconnect(true);
    }
  };
}
