"""The database file: one SQLite file, numbered migrations, export and import.

The store saves and loads. It doesn't decide anything.
"""

from __future__ import annotations

import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import date
from typing import TYPE_CHECKING, Any

from .errors import CoreError, Invalid
from .model import Chore, Member, Redemption, Reward, Turn
from .schedule import Pauses, Schedule

if TYPE_CHECKING:
    from collections.abc import Iterator, Sequence
    from pathlib import Path

# Append only. Never edit one that has been released.
MIGRATIONS = (
    """
    CREATE TABLE setting (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE reward (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        icon TEXT,
        cost INTEGER NOT NULL CHECK (cost >= 0),
        cooldown_days INTEGER NOT NULL DEFAULT 0,
        max_per_kid INTEGER,
        max_total INTEGER,
        needs_approval INTEGER NOT NULL DEFAULT 1,
        archived INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE member (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('parent', 'kid')),
        color TEXT,
        avatar TEXT,
        ha_user_id TEXT UNIQUE,
        notify TEXT,
        goal_id INTEGER REFERENCES reward (id),
        archived INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE chore (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        icon TEXT,
        who TEXT NOT NULL CHECK (who IN ('each', 'anyone', 'turns', 'together')),
        schedule TEXT NOT NULL,
        points INTEGER NOT NULL CHECK (points >= 0),
        needs_approval INTEGER NOT NULL DEFAULT 1,
        auto_approve_days INTEGER,
        bonus INTEGER NOT NULL DEFAULT 0,
        since TEXT NOT NULL,
        archived INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE chore_member (
        chore_id INTEGER NOT NULL REFERENCES chore (id),
        member_id INTEGER NOT NULL REFERENCES member (id),
        position INTEGER NOT NULL,
        PRIMARY KEY (chore_id, member_id)
    );
    -- A null chore is the whole family away. A null end is "until further notice".
    CREATE TABLE pause (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chore_id INTEGER REFERENCES chore (id),
        first_day TEXT NOT NULL,
        last_day TEXT
    );
    CREATE TABLE turn (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chore_id INTEGER NOT NULL REFERENCES chore (id),
        period TEXT NOT NULL,
        slot INTEGER NOT NULL,
        kid_id INTEGER REFERENCES member (id),
        due TEXT,
        closes TEXT,
        state TEXT NOT NULL
            CHECK (state IN ('open', 'waiting', 'approved', 'skipped', 'missed')),
        points INTEGER NOT NULL,
        late INTEGER NOT NULL DEFAULT 0,
        acted_on TEXT,
        done_at TEXT,
        note TEXT,
        redo_on TEXT,
        decided_on TEXT,
        thanks TEXT,
        rev INTEGER NOT NULL DEFAULT 1,
        UNIQUE (chore_id, period, slot)
    );
    CREATE INDEX turn_state ON turn (state);
    CREATE TABLE participation (
        turn_id INTEGER NOT NULL REFERENCES turn (id) ON DELETE CASCADE,
        member_id INTEGER NOT NULL REFERENCES member (id),
        PRIMARY KEY (turn_id, member_id)
    );
    CREATE TABLE redemption (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reward_id INTEGER NOT NULL REFERENCES reward (id),
        member_id INTEGER NOT NULL REFERENCES member (id),
        cost INTEGER NOT NULL,
        state TEXT NOT NULL CHECK (state IN ('waiting', 'approved', 'declined')),
        asked_on TEXT NOT NULL,
        decided_on TEXT,
        rev INTEGER NOT NULL DEFAULT 1
    );
    -- What was done, by whom, and the rows as they were before, so it can be undone.
    CREATE TABLE action (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        at TEXT NOT NULL,
        day TEXT NOT NULL,
        role TEXT NOT NULL,
        member_id INTEGER REFERENCES member (id),
        kind TEXT NOT NULL,
        changes TEXT NOT NULL DEFAULT '[]',
        undone_by INTEGER REFERENCES action (id)
    );
    -- turn_id and redemption_id may outlive their rows when something is undone.
    CREATE TABLE ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        member_id INTEGER NOT NULL REFERENCES member (id),
        delta INTEGER NOT NULL,
        kind TEXT NOT NULL,
        note TEXT,
        turn_id INTEGER,
        redemption_id INTEGER,
        action_id INTEGER NOT NULL REFERENCES action (id),
        at TEXT NOT NULL
    );
    CREATE INDEX ledger_member ON ledger (member_id);
    CREATE INDEX ledger_action ON ledger (action_id);
    CREATE TRIGGER ledger_no_update BEFORE UPDATE ON ledger
        BEGIN SELECT RAISE(ABORT, 'the ledger is append-only'); END;
    CREATE TRIGGER ledger_no_delete BEFORE DELETE ON ledger
        BEGIN SELECT RAISE(ABORT, 'the ledger is append-only'); END;
    """,
)
VERSION = len(MIGRATIONS)

# Parents before children, so an import satisfies the references as it goes.
TABLES = (
    "setting",
    "reward",
    "member",
    "chore",
    "chore_member",
    "pause",
    "turn",
    "participation",
    "redemption",
    "action",
    "ledger",
)


class Store:
    """One open database. Safe to call from several threads."""

    def __init__(self, path: str | Path) -> None:
        """Open the file, creating or upgrading it if needed."""
        self.path = str(path)
        self._lock = threading.RLock()
        self._db = self._connect(self.path)
        try:
            self._upgrade()
        except BaseException:
            self._db.close()
            raise

    @staticmethod
    def _connect(path: str) -> sqlite3.Connection:
        db = sqlite3.connect(path, isolation_level=None, check_same_thread=False, timeout=10)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")
        db.execute("PRAGMA journal_mode = WAL")
        return db

    def _upgrade(self) -> None:
        found = self._db.execute("PRAGMA user_version").fetchone()[0]
        if found > VERSION:
            raise CoreError("This database was made by a newer version of ChoreControl.")
        if 0 < found < VERSION and self.path != ":memory:":
            copy = sqlite3.connect(f"{self.path}.v{found}.bak")
            with copy:
                self._db.backup(copy)
            copy.close()
        migrate(self._db, VERSION)

    def close(self) -> None:
        """Close the file."""
        with self._lock:
            self._db.close()

    def freeze(self) -> None:
        """Get ready for the file to be copied by a backup, without stopping anyone.

        Everything so far moves into the main file, which then stays untouched: new
        changes go to the `-wal` file beside it. Whatever moment each file is copied
        at, the pair opens cleanly, because SQLite ignores a half-written tail.
        """
        with self._lock:
            self._db.execute("PRAGMA wal_autocheckpoint = 0")
            self._db.execute("PRAGMA wal_checkpoint(TRUNCATE)")

    def thaw(self) -> None:
        """Go back to normal after a backup."""
        with self._lock:
            self._db.execute("PRAGMA wal_autocheckpoint = 1000")
            self._db.execute("PRAGMA wal_checkpoint(PASSIVE)")

    @contextmanager
    def reading(self) -> Iterator[None]:
        """Keep a set of reads consistent with each other."""
        with self._lock:
            yield

    @contextmanager
    def writing(self) -> Iterator[None]:
        """Save everything in the block, or nothing."""
        with self._lock:
            if self._db.in_transaction:  # already inside a larger write
                yield
                return
            self._db.execute("BEGIN IMMEDIATE")
            try:
                yield
            except BaseException:
                self._db.execute("ROLLBACK")
                raise
            self._db.execute("COMMIT")

    # Generic access. Table and column names come from this package, never from callers.

    def rows(self, sql: str, args: Sequence[Any] = ()) -> list[sqlite3.Row]:
        """Run a query."""
        with self._lock:
            return self._db.execute(sql, args).fetchall()

    def one(self, sql: str, args: Sequence[Any] = ()) -> Any:
        """Return the first column of the first row, or None."""
        found = self.rows(sql, args)
        return found[0][0] if found else None

    def run(self, sql: str, args: Sequence[Any] = ()) -> None:
        """Run a statement."""
        with self._lock:
            self._db.execute(sql, args)

    def insert(self, table: str, **values: Any) -> int:
        """Add a row and return its id."""
        marks = ", ".join("?" * len(values))
        sql = f"INSERT INTO {table} ({', '.join(values)}) VALUES ({marks})"  # nosec B608
        with self._lock:
            return self._db.execute(sql, [_plain(v) for v in values.values()]).lastrowid or 0

    def update(self, table: str, row_id: int, **values: Any) -> None:
        """Change a row."""
        names = ", ".join(f"{name} = ?" for name in values)
        sql = f"UPDATE {table} SET {names} WHERE id = ?"  # nosec B608
        with self._lock:
            self._db.execute(sql, [*(_plain(v) for v in values.values()), row_id])

    def raw(self, table: str, row_id: int) -> dict[str, Any] | None:
        """Return a row as stored, with a turn's kids included."""
        found = self.rows(f"SELECT * FROM {table} WHERE id = ?", (row_id,))  # nosec B608
        if not found:
            return None
        row = dict(found[0])
        if table == "turn":
            row["kids"] = self._turn_kids(row_id)
        return row

    def put_raw(self, table: str, row_id: int, row: dict[str, Any] | None) -> None:
        """Put a row back exactly as `raw` returned it; None removes it."""
        if row is None:
            self.run(f"DELETE FROM {table} WHERE id = ?", (row_id,))  # nosec B608
            return
        values = {k: v for k, v in row.items() if k != "kids"}
        if self.raw(table, row_id) is None:
            self.insert(table, **values)
        else:
            self.update(table, row_id, **values)
        if table == "turn":
            self.set_turn_kids(row_id, row["kids"])

    def setting(self, key: str) -> Any:
        """Return a saved setting, or None."""
        value = self.one("SELECT value FROM setting WHERE key = ?", (key,))
        return None if value is None else json.loads(value)

    def set_setting(self, key: str, value: Any) -> None:
        """Save a setting."""
        self.run("INSERT OR REPLACE INTO setting VALUES (?, ?)", (key, json.dumps(value)))

    # Typed access

    def members(self) -> dict[int, Member]:
        """Everyone, archived included, by id."""
        found = self.rows("SELECT * FROM member ORDER BY id")
        return {r["id"]: Member(**{**dict(r), "archived": bool(r["archived"])}) for r in found}

    def chores(self) -> dict[int, Chore]:
        """Every chore, archived included, by id."""
        kids: dict[int, list[int]] = {}
        for r in self.rows("SELECT * FROM chore_member ORDER BY chore_id, position"):
            kids.setdefault(r["chore_id"], []).append(r["member_id"])
        out = {}
        for r in self.rows("SELECT * FROM chore ORDER BY id"):
            row = dict(r)
            row["schedule"] = Schedule.from_dict(json.loads(row["schedule"]))
            row["since"] = date.fromisoformat(row["since"])
            for flag in ("needs_approval", "bonus", "archived"):
                row[flag] = bool(row[flag])
            out[r["id"]] = Chore(**row, kids=tuple(kids.get(r["id"], ())))
        return out

    def set_chore_kids(self, chore_id: int, kids: Sequence[int]) -> None:
        """Replace who a chore is for, in rotation order."""
        self.run("DELETE FROM chore_member WHERE chore_id = ?", (chore_id,))
        for position, kid in enumerate(kids):
            self.insert("chore_member", chore_id=chore_id, member_id=kid, position=position)

    def pauses(self, chore_id: int | None) -> Pauses:
        """Days off for a chore, family ones included."""
        found = self.rows(
            "SELECT first_day, last_day FROM pause WHERE chore_id IS NULL OR chore_id = ?",
            (chore_id,),
        )
        return Pauses([(date.fromisoformat(r[0]), _day(r[1])) for r in found])

    def turns(self, where: str = "1", args: Sequence[Any] = ()) -> list[Turn]:
        """Return stored turns, oldest first."""
        kids: dict[int, list[int]] = {}
        picked = f"SELECT id FROM turn WHERE {where}"  # nosec B608
        for r in self.rows(
            f"SELECT * FROM participation WHERE turn_id IN ({picked}) ORDER BY member_id",  # nosec B608
            args,
        ):
            kids.setdefault(r["turn_id"], []).append(r["member_id"])
        out = []
        for r in self.rows(f"SELECT * FROM turn WHERE {where} ORDER BY id", args):  # nosec B608
            row = dict(r)
            row["late"] = bool(row["late"])
            for name in ("due", "closes", "acted_on", "redo_on", "decided_on"):
                row[name] = _day(row[name])
            out.append(Turn(**row, kids=tuple(kids.get(r["id"], ()))))
        return out

    def recent_turns(self, chore_id: int | None = None) -> dict[int, list[Turn]]:
        """Return the turns that can affect what's open now, by chore (or for one).

        That is anything unfinished plus the latest few of each, so this stays quick
        however many years of history there are.
        """
        out: dict[int, list[Turn]] = {}
        only = "1" if chore_id is None else "chore_id = ?"
        args = () if chore_id is None else (chore_id,)
        recent = self.rows(
            f"""SELECT id FROM (
                SELECT id, state,
                    ROW_NUMBER() OVER (PARTITION BY chore_id, slot ORDER BY id DESC) AS n
                FROM turn WHERE {only}
            ) WHERE n <= 20 OR state IN ('open', 'waiting')""",  # nosec B608
            args,
        )
        ids = json.dumps([r[0] for r in recent])
        for turn in self.turns("id IN (SELECT value FROM json_each(?))", (ids,)):
            out.setdefault(turn.chore_id, []).append(turn)
        return out

    def _turn_kids(self, turn_id: int) -> list[int]:
        found = self.rows(
            "SELECT member_id FROM participation WHERE turn_id = ? ORDER BY member_id", (turn_id,)
        )
        return [r[0] for r in found]

    def set_turn_kids(self, turn_id: int, kids: Sequence[int]) -> None:
        """Replace who did a turn."""
        self.run("DELETE FROM participation WHERE turn_id = ?", (turn_id,))
        for kid in kids:
            self.insert("participation", turn_id=turn_id, member_id=kid)

    def rewards(self) -> dict[int, Reward]:
        """Every reward, archived included, by id."""
        out = {}
        for r in self.rows("SELECT * FROM reward ORDER BY cost, id"):
            flags = {k: bool(r[k]) for k in ("needs_approval", "archived")}
            out[r["id"]] = Reward(**{**dict(r), **flags})
        return out

    def redemptions(self, where: str = "1", args: Sequence[Any] = ()) -> list[Redemption]:
        """Return reward requests, oldest first."""
        out = []
        for r in self.rows(f"SELECT * FROM redemption WHERE {where} ORDER BY id", args):  # nosec B608
            days = {k: _day(r[k]) for k in ("asked_on", "decided_on")}
            out.append(Redemption(**{**dict(r), **days}))
        return out

    def balances(self) -> dict[int, int]:
        """Everyone's points. Always the sum of the ledger, never a stored total."""
        out = dict.fromkeys(self.members(), 0)
        for r in self.rows("SELECT member_id, SUM(delta) FROM ledger GROUP BY member_id"):
            out[r[0]] = r[1]
        return out

    # Export and import

    def export(self) -> dict[str, Any]:
        """Return everything, in a form that survives JSON."""
        with self.reading():
            tables = {
                t: [dict(r) for r in self.rows(f"SELECT * FROM {t}")]  # nosec B608
                for t in TABLES  # nosec B608
            }
        return {"chorecontrol": VERSION, "tables": tables}

    def load(self, data: dict[str, Any]) -> None:
        """Replace everything with an export, from this version or an older one.

        The export is rebuilt and checked separately first. If anything is wrong with
        it, the current data isn't touched.
        """
        version = data.get("chorecontrol") if isinstance(data, dict) else None
        if not isinstance(version, int) or not 1 <= version <= VERSION:
            raise Invalid("That isn't an export this version can read.")
        fresh = self._connect(":memory:")
        try:
            migrate(fresh, version)
            _fill(fresh, data)
            migrate(fresh, VERSION)
            with self._lock:
                if self._db.in_transaction:
                    raise CoreError("Can't import in the middle of another change.")
                fresh.backup(self._db)
        except (sqlite3.Error, KeyError, TypeError, AttributeError) as err:
            raise Invalid("That export is damaged, so nothing was changed.") from err
        finally:
            fresh.close()


def migrate(db: sqlite3.Connection, target: int) -> None:
    """Bring a database up to `target`. Each step is saved whole or not at all."""
    for number in range(db.execute("PRAGMA user_version").fetchone()[0], target):
        try:
            db.executescript(
                f"BEGIN; {MIGRATIONS[number]}; PRAGMA user_version = {number + 1}; COMMIT"
            )
        except sqlite3.Error:
            if db.in_transaction:
                db.execute("ROLLBACK")
            raise


def _fill(db: sqlite3.Connection, data: dict[str, Any]) -> None:
    db.execute("BEGIN")
    db.execute("PRAGMA defer_foreign_keys = ON")
    for table, rows in data["tables"].items():
        if table not in TABLES:
            raise KeyError(table)
        known = {r["name"] for r in db.execute(f"PRAGMA table_info({table})")}
        for row in rows:
            if not set(row) <= known:
                raise KeyError(table)
            marks = ", ".join("?" * len(row))
            db.execute(
                f"INSERT INTO {table} ({', '.join(row)}) VALUES ({marks})",  # nosec B608
                list(row.values()),
            )
    db.execute("COMMIT")


def _plain(value: Any) -> Any:
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, Schedule):
        return json.dumps(value.to_dict())
    return value


def _day(value: str | None) -> date | None:
    return date.fromisoformat(value) if value else None
