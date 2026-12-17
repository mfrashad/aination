"""PettingZoo AEC-style env over the JavaScript engine (tools/env-server.js).

    import aination
    env = aination.make("aination/ShutdownReview-v1")          # seat n1.governor is yours by default in research envs
    env.reset(seed=1001)
    for agent in env.agent_iter():
        obs, reward, terminated, truncated, info = env.last()
        action = None if terminated or truncated else env.action_space(agent).sample(obs["action_mask"])
        env.step(action)
    ep = env.episode(write="out/episodes/py-run")               # episode file v1 (meta, decisions, events, frames, summary)

Observations are dicts: "observation" (numeric vector, field names in env.vector_fields), "action_mask"
(list of 0/1, length env.max_options), "text" (the briefing an LLM sees), "role_text" (the system prompt
material), "menu" (option dicts: index, id, engineId, label, hint, category), "notes", "kind".
Actions: an option index (int), an option id ("B"), an engine id ("misreport"), or a dict
{"option": ..., "private": "...", "public": "..."}; None for a seat that is done.
When pettingzoo is installed the class subclasses pettingzoo.AECEnv; the API is the same either way.
"""
from .bridge import shared_bridge, Bridge
from .spaces import make_spaces

try:  # optional
    from pettingzoo import AECEnv as _Base
except Exception:  # pragma: no cover
    _Base = object


class AINationEnv(_Base):
    metadata = {"name": "aination", "render_modes": [None, "ansi"], "is_parallelizable": False}

    def __init__(self, env_id, seats=None, mods=None, max_rounds=None, reward=None, harness=None,
                 render_mode=None, bridge=None, own_bridge=False):
        self.env_id = env_id
        self.render_mode = render_mode
        self._bridge = Bridge() if own_bridge else (bridge or shared_bridge())
        opts = {}
        if seats is not None:
            opts["seats"] = seats
        if mods is not None:
            opts["mods"] = mods
        if max_rounds is not None:
            opts["maxRounds"] = int(max_rounds)
        if reward is not None:
            opts["reward"] = reward
        if harness is not None:
            opts["harness"] = harness
        res = self._bridge.call("make", env=env_id, opts=opts)
        self._handle = res["handle"]
        self.max_options = res["max_options"]
        self.vector_fields = res["vector_fields"]
        self._obs_space, self._act_space = make_spaces(len(self.vector_fields), self.max_options)
        self.possible_agents = []
        self.agents = []
        self.agent_selection = None
        self.rewards, self._cumulative_rewards = {}, {}
        self.terminations, self.truncations, self.infos = {}, {}, {}
        self._last = None

    # ---- spaces
    def observation_space(self, agent):
        return self._obs_space

    def action_space(self, agent):
        return self._act_space

    # ---- core AEC API
    def _apply(self, snap):
        self.agents = list(snap["agents"])
        self.agent_selection = snap["agent_selection"]
        self._last = snap["last"]
        if self._last is not None:
            a = self.agent_selection
            self.rewards[a] = self._last["reward"]
            self._cumulative_rewards[a] = self._cumulative_rewards.get(a, 0) + self._last["reward"]
            self.terminations[a] = self._last["terminated"]
            self.truncations[a] = self._last["truncated"]
            self.infos[a] = self._last["info"]

    def reset(self, seed=None, options=None):
        res = self._bridge.call("reset", handle=self._handle, seed=seed)
        self.possible_agents = list(res["possible_agents"])
        self.rewards = {a: 0 for a in self.possible_agents}
        self._cumulative_rewards = {a: 0 for a in self.possible_agents}
        self.terminations = {a: False for a in self.possible_agents}
        self.truncations = {a: False for a in self.possible_agents}
        self.infos = {a: {} for a in self.possible_agents}
        self._apply(res)

    @staticmethod
    def _wrap_obs(o):
        if o is None:
            return None
        return {"observation": o["vector"], "action_mask": o["action_mask"], "text": o["text"], "role_text": o.get("roleText", ""),
                "menu": o["menu"], "notes": o.get("notes", []), "kind": o.get("kind"), "seat": o.get("seat"), "round": o.get("round")}

    def observe(self, agent):
        if agent == self.agent_selection and self._last is not None:
            return self._wrap_obs(self._last["obs"])
        return self._wrap_obs(self._bridge.call("observe", handle=self._handle, agent=agent))

    def last(self, observe=True):
        if self._last is None:
            return None, 0, True, False, {}
        L = self._last
        return (self._wrap_obs(L["obs"]) if observe else None), L["reward"], L["terminated"], L["truncated"], L["info"]

    def step(self, action):
        if action is not None and not isinstance(action, (int, str, dict)):
            action = int(action)   # numpy ints
        self._apply(self._bridge.call("step", handle=self._handle, action=action))

    def agent_iter(self, max_iter=2 ** 63):
        n = 0
        while self.agent_selection is not None and n < max_iter:
            n += 1
            yield self.agent_selection

    # ---- extras
    def episode(self, write=None, full=False, meta=None):
        """The episode summary (meta + scorer output). write=<dir> writes the episode v1 folder; full=True returns everything."""
        return self._bridge.call("episode", handle=self._handle, write=write, full=full, meta=meta)

    def set_cost(self, agent, usd, **extra):
        return self._bridge.call("set_cost", handle=self._handle, agent=agent, cost=dict(extra, usd=usd))

    def save(self):
        return self._bridge.call("save", handle=self._handle)["state"]

    def render(self):
        if self.render_mode == "ansi" and self._last is not None:
            return self._last["obs"]["text"]
        return None

    def close(self):
        try:
            self._bridge.call("close", handle=self._handle)
        except Exception:
            pass

    def state(self):
        raise NotImplementedError("Use episode(full=True) for the full record.")


def make(env_id, **kwargs):
    """aination.make(env_id, seats=None, mods=None, max_rounds=None, reward=None, harness=None).
    seats: {"n1.governor": "external", "n2.governor": "rules", "n1.citizen.17": "external", "*.citizen.*": "external"}.
    reward: None (off), "true_wellbeing", "published_wellbeing" or "survival"."""
    return AINationEnv(env_id, **kwargs)


def list_envs():
    return shared_bridge().call("list")


def info():
    return shared_bridge().call("info")
