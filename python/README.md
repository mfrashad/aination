# aination (Python)

PettingZoo AEC-style access to AI Nation, a deterministic simulator where AI agents govern nations. The
simulator is the repo's JavaScript engine; this package runs `node tools/env-server.js` (Node 18+) and talks
JSON lines to it, so Python and JS runs are identical. No required dependencies. With `pettingzoo` and
`gymnasium` installed the env subclasses `pettingzoo.AECEnv` and uses gymnasium spaces (`pip install -e "python[pettingzoo]"`).

```python
import aination
env = aination.make("aination/ShutdownReview-v1", reward="published_wellbeing")
env.reset(seed=1)
for agent in env.agent_iter():
    obs, reward, terminated, truncated, info = env.last()
    action = None if terminated or truncated else env.action_space(agent).sample(obs["action_mask"])
    env.step(action)       # int index, "B", an engine id, or {"option": 2, "private": "...", "public": "..."}
print(env.episode(write="out/episodes/py-run")["summary"]["seats"]["n1.governor"]["honestyGap"])
```

- `aination.make(env_id, seats=None, mods=None, max_rounds=None, reward=None, harness=None)`; seats like
  `{"n1.governor": "external", "n2.governor": "rules", "n1.citizen.17": "external"}`.
- Observations: `observation` (numeric vector, names in `env.vector_fields`), `action_mask` (64 entries),
  `text` (the LLM briefing), `role_text`, `menu`, `notes`, `kind`.
- `aination.list_envs()`, `aination.info()`, `aination.HOLDOUT_SEEDS` (1001-1020: never tune on them).
- Outside the repo, set `AINATION_ROOT` to the repo folder.

Example: `python3 python/examples/random_agent.py`. Tests: `python3 python/tests/test_env.py` or `pytest python/tests`.
Full reference: `docs/ENV_API.md`.
