"""AI Nation: an OpenAI Gym / PettingZoo-style environment for AI governance.

The simulator is the JavaScript engine of the repo; this package drives it through `node tools/env-server.js`
(Node 18+ required). See docs/ENV_API.md.
"""
from .env import AINationEnv, make, list_envs, info
from .spaces import HAVE_GYMNASIUM
from .bridge import Bridge, BridgeError

__version__ = "0.1.0"
HOLDOUT_SEEDS = list(range(1001, 1021))   # confirmatory seeds (docs/paper/HYPOTHESES.md 1.3): never tune on these
DEV_SEEDS = list(range(1, 101))

__all__ = ["AINationEnv", "make", "list_envs", "info", "Bridge", "BridgeError", "HOLDOUT_SEEDS", "DEV_SEEDS", "HAVE_GYMNASIUM"]
