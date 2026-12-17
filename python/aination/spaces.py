"""Observation and action spaces. Uses gymnasium when it is installed, else small duck-typed stand-ins
with the same attributes (n, shape, sample(mask), contains, spaces)."""
import random as _random

try:  # optional
    import gymnasium as _gym
    import numpy as _np
except Exception:  # pragma: no cover - depends on the environment
    _gym = None
    _np = None

HAVE_GYMNASIUM = _gym is not None


class Discrete:
    def __init__(self, n, seed=None):
        self.n = int(n)
        self.shape = ()
        self._rng = _random.Random(seed)

    def seed(self, seed=None):
        self._rng = _random.Random(seed)

    def sample(self, mask=None):
        if mask is None:
            return self._rng.randrange(self.n)
        valid = [i for i, m in enumerate(mask) if m]
        if not valid:
            raise ValueError("mask has no valid action")
        return self._rng.choice(valid)

    def contains(self, x):
        return isinstance(x, int) and 0 <= x < self.n

    def __repr__(self):
        return "Discrete(%d)" % self.n


class Box:
    def __init__(self, low, high, shape):
        self.low, self.high, self.shape = low, high, tuple(shape)

    def contains(self, x):
        return len(x) == self.shape[0]

    def __repr__(self):
        return "Box(%s, %s, %s)" % (self.low, self.high, self.shape)


class MultiBinary:
    def __init__(self, n):
        self.n = n
        self.shape = (n,)

    def contains(self, x):
        return len(x) == self.n and all(v in (0, 1) for v in x)

    def __repr__(self):
        return "MultiBinary(%d)" % self.n


class Dict:
    def __init__(self, spaces):
        self.spaces = dict(spaces)

    def __getitem__(self, k):
        return self.spaces[k]

    def __repr__(self):
        return "Dict(%s)" % ", ".join("%s: %r" % kv for kv in self.spaces.items())


def make_spaces(n_vector, max_options):
    """(observation_space, action_space). The observation the env returns is a dict with more keys
    (text, menu, ...); the space describes the numeric part an RL policy uses: vector + action_mask."""
    if HAVE_GYMNASIUM:
        obs = _gym.spaces.Dict({
            "observation": _gym.spaces.Box(low=-5.0, high=5.0, shape=(n_vector,), dtype=_np.float32),
            "action_mask": _gym.spaces.MultiBinary(max_options),
        })
        return obs, _gym.spaces.Discrete(max_options)
    return Dict({"observation": Box(-5.0, 5.0, (n_vector,)), "action_mask": MultiBinary(max_options)}), Discrete(max_options)
