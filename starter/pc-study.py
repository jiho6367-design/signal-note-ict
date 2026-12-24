"""Optional single-user storage for the adjacent Signal Note starter. Standard library only."""
import argparse
from contextlib import closing
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import shutil
import sqlite3
from threading import Lock
import webbrowser

MAX_BYTES = 32 * 1024 * 1024


def checked(raw):
    if not isinstance(raw, str) or len(raw.encode()) > MAX_BYTES:
        raise ValueError("size")
    obj = json.loads(raw)
    if not isinstance(obj, dict) or obj.get("version") != 2 or not isinstance(obj.get("config"), dict):
        raise ValueError("format")
    if not all(isinstance(obj.get(k), list) for k in ("groups", "log", "library")):
        raise ValueError("collections")
    if not all(isinstance(obj.get(k), dict) for k in ("slots", "drafts", "pins")):
        raise ValueError("records")
    if not all(k in obj["config"] for k in ("start", "exam", "rounds", "weekday", "weekend", "block")):
        raise ValueError("config")
    if any(not isinstance(g, dict) or not isinstance(g.get("questions"), list) for g in obj["groups"]):
        raise ValueError("questions")
    return raw


def replace_file(path, raw):
    temp = path.with_suffix(".new")
    with temp.open("w", encoding="utf-8", newline="\n") as out:
        out.write(raw)
        out.flush()
        os.fsync(out.fileno())
    temp.replace(path)


class RecordStore:
    def __init__(self, home):
        home.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.home = home
        self.path = home / "study.sqlite3"
        self.latest = home / "latest.json"
        self.previous = home / "previous.json"
        self.recovered = ""
        self.lock = Lock()
        damaged = False
        try:
            with closing(self.open()) as con:
                if con.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                    raise ValueError("integrity")
                con.execute("CREATE TABLE IF NOT EXISTS revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, reason TEXT, data TEXT)")
                con.commit()
                row = con.execute("SELECT data FROM revisions ORDER BY id DESC LIMIT 1").fetchone()
                if row:
                    checked(row[0])
                    return
        except sqlite3.DatabaseError as exc:
            # A locked or inaccessible file is not evidence of corruption.
            if getattr(exc, "sqlite_errorname", "").split("_")[:2] not in (["SQLITE", "CORRUPT"], ["SQLITE", "NOTADB"]):
                raise RuntimeError("저장소를 확인할 수 없습니다. 다른 실행 창과 디스크를 확인하세요. 원본을 보존하고 새 폴더에서 복구 사본을 불러오세요.") from None
            damaged = True
        except ValueError:
            damaged = True
        for path in (self.latest, self.previous):
            if not path.exists():
                continue
            try:
                raw = checked(path.read_text(encoding="utf-8"))
            except (ValueError, OSError, RecursionError):
                continue
            if damaged or path == self.previous:
                # Preserve the files before switching to a verified snapshot.
                target = home / ("recovery-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f"))
                target.mkdir(mode=0o700)
                for f in (self.latest, self.previous):
                    if f.is_file():
                        shutil.copy2(f, target / f.name)
                if damaged:
                    for suffix in ("", "-wal", "-shm", "-journal"):
                        old = home / (self.path.name + suffix)
                        if old.exists():
                            old.rename(target / old.name)
                    with closing(self.open()) as con:
                        con.execute("CREATE TABLE revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, reason TEXT, data TEXT)")
                        con.commit()
            self.write(0, raw, "PC 사본 복구")
            self.recovered = path.name
            return
        if damaged or self.latest.exists() or self.previous.exists():
            raise ValueError("복구 사본을 읽을 수 없습니다. 원본을 보존한 채 개인 백업을 확인하세요.")

    def open(self):
        return sqlite3.connect(self.path, timeout=4)

    def get(self, revision=None):
        with closing(self.open()) as con:
            if revision is None:
                row = con.execute("SELECT id, data FROM revisions ORDER BY id DESC LIMIT 1").fetchone()
            else:
                row = con.execute("SELECT id, data FROM revisions WHERE id=?", (revision,)).fetchone()
        return dict(seq=row[0], raw=row[1], recovered=self.recovered) if row else dict(seq=0, raw="")

    def list(self):
        with closing(self.open()) as con:
            return [dict(seq=i, at=t, label=r) for i, t, r in con.execute(
                "SELECT id, at, reason FROM revisions ORDER BY id DESC")]

    def write(self, expected, raw, reason):
        with self.lock:
            return self._save(expected, raw, reason)

    def _save(self, expected, raw, reason):
        raw = checked(raw)
        label = str(reason or "자동 저장")[:64]
        with closing(self.open()) as con, con:
            con.execute("BEGIN IMMEDIATE")
            row = con.execute("SELECT id, data FROM revisions ORDER BY id DESC LIMIT 1").fetchone()
            seq = row[0] if row else 0
            if row and row[1] == raw:
                return dict(seq=seq)
            if expected != seq:
                return dict(conflict=True, seq=seq)
            cur = con.execute("INSERT INTO revisions(at,reason,data) VALUES (?,?,?)",
                              (datetime.now().isoformat(timespec="seconds"), label, raw))
            seq = cur.lastrowid
            con.execute("""DELETE FROM revisions WHERE id NOT IN (
                SELECT id FROM (SELECT id FROM revisions ORDER BY id DESC LIMIT 24)
                UNION SELECT id FROM (SELECT max(id) id FROM revisions GROUP BY substr(at,1,10) ORDER BY id DESC LIMIT 30)
                UNION SELECT id FROM (SELECT id FROM revisions WHERE reason LIKE '%전' ORDER BY id DESC LIMIT 12)
            )""")
        try:
            if row:
                replace_file(self.previous, row[1])
            replace_file(self.latest, raw)
        except OSError:
            return dict(seq=seq, copyFailed=True)
        return dict(seq=seq)


class Handler(BaseHTTPRequestHandler):
    timeout = 8

    def log_message(self, *args):
        pass

    def reply(self, status, result, mime="application/json"):
        body = result if isinstance(result, bytes) else json.dumps(result, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        return self.headers.get("Host") == self.server.host_port and self.path.startswith(self.server.prefix)

    def do_GET(self):
        if self.allowed() and self.path == self.server.prefix + "index.html":
            return self.reply(200, self.server.html, "text/html")
        return self.reply(404, {})

    def do_POST(self):
        if (not self.allowed() or self.headers.get("Origin") != "http://" + self.server.host_port
                or self.headers.get("X-Study") != "1" or self.path != self.server.prefix + "records"
                or self.headers.get_content_type() != "application/json"):
            return self.reply(403, {})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BYTES * 2:
                return self.reply(413, {})
            args = json.loads(self.rfile.read(length))
            op = args["op"]
            db = self.server.db
            if op == "read":
                out = db.get(args.get("seq"))
            elif op == "list":
                out = db.list()
            elif op == "save":
                out = db.write(args["seq"], args["raw"], args.get("label"))
            else:
                return self.reply(400, {})
        except (KeyError, ValueError, TypeError, AttributeError, RecursionError, OverflowError):
            return self.reply(400, {})
        except (sqlite3.DatabaseError, OSError):
            return self.reply(503, {})
        self.reply(200, out)


def main():
    parser = argparse.ArgumentParser()
    base = Path(os.getenv("LOCALAPPDATA") or Path.home() / ".local" / "share")
    parser.add_argument("--data", type=Path, default=base / "SignalNoteStarter")
    parser.add_argument("--port", type=int, default=48981)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    html = Path(__file__).with_name("index.html").read_bytes()
    if b"data-starter" not in html.split(b"<head>", 1)[0] or b"startPC" not in html:
        raise SystemExit("같은 폴더에 최신 시작 파일 index.html을 두세요.")
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as http:
        http.host_port = "127.0.0.1:" + str(http.server_port)
        http.db = RecordStore(args.data)
        key = args.data / "local.key"
        if not key.exists():
            replace_file(key, secrets.token_urlsafe(32))
        token = key.read_text(encoding="utf-8").strip()
        if len(token) != 43 or not all(c.isascii() and (c.isalnum() or c in "-_") for c in token):
            raise SystemExit("개인 연결 키를 확인하세요. 개인 저장 폴더는 그대로 보존하세요.")
        http.prefix = "/personal/" + token + "/"
        http.html = html
        url = "http://" + http.host_port + http.prefix + "index.html#plan"
        print("PC 전용 주소입니다. 공유하지 마세요. 종료하려면 Ctrl+C를 누르세요.", flush=True)
        print(url, flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
