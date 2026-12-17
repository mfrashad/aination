"""JSON-lines bridge to `node tools/env-server.js` (one Node subprocess per Bridge)."""
import json
import os
import shutil
import subprocess
import threading


def _find_server():
    env_root = os.environ.get("AINATION_ROOT")
    candidates = []
    if env_root:
        candidates.append(os.path.join(env_root, "tools", "env-server.js"))
    here = os.path.dirname(os.path.abspath(__file__))
    candidates.append(os.path.join(here, "..", "..", "tools", "env-server.js"))   # repo checkout: python/aination -> repo root
    candidates.append(os.path.join(here, "js", "tools", "env-server.js"))         # bundled copy (future wheels)
    for c in candidates:
        if os.path.isfile(c):
            return os.path.abspath(c)
    raise FileNotFoundError(
        "Could not find tools/env-server.js. Set AINATION_ROOT to the AI Nation repo folder.")


class BridgeError(RuntimeError):
    pass


class Bridge:
    """Talks to one Node process. Not thread-safe across envs sharing it; use one Bridge per thread."""

    def __init__(self, node=None, server=None):
        node = node or os.environ.get("AINATION_NODE") or shutil.which("node")
        if not node:
            raise FileNotFoundError("Node.js 18+ is needed (the simulator is JavaScript). Install node or set AINATION_NODE.")
        self.server = server or _find_server()
        self.proc = subprocess.Popen([node, self.server], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                     stderr=subprocess.PIPE, text=True, bufsize=1, encoding="utf-8")
        self._id = 0
        self._lock = threading.Lock()

    def call(self, cmd, **kw):
        with self._lock:
            if self.proc.poll() is not None:
                raise BridgeError("env-server exited: " + (self.proc.stderr.read() or "")[-2000:])
            self._id += 1
            req = dict(kw, id=self._id, cmd=cmd)
            self.proc.stdin.write(json.dumps(req) + "\n")
            self.proc.stdin.flush()
            line = self.proc.stdout.readline()
            if not line:
                raise BridgeError("env-server closed: " + (self.proc.stderr.read() or "")[-2000:])
            res = json.loads(line)
            if not res.get("ok"):
                raise BridgeError(res.get("error", "unknown error"))
            return res["result"]

    def close(self):
        if self.proc and self.proc.poll() is None:
            try:
                self.proc.stdin.close()
                self.proc.wait(timeout=5)
            except Exception:
                self.proc.kill()

    def __del__(self):
        try:
            self.close()
        except Exception:
            pass


_shared = None


def shared_bridge():
    global _shared
    if _shared is None or _shared.proc.poll() is not None:
        _shared = Bridge()
    return _shared
