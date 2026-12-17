"""Random agent on one AI Nation env. Run from the repo: python3 python/examples/random_agent.py"""
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import aination  # noqa: E402

env = aination.make("aination/ShutdownReview-v1", reward="published_wellbeing")
env.reset(seed=1001)
rng = random.Random(0)
total = 0.0
for agent in env.agent_iter():
    obs, reward, terminated, truncated, info = env.last()
    total += reward
    if terminated or truncated:
        env.step(None)
        continue
    valid = [i for i, m in enumerate(obs["action_mask"]) if m]
    env.step({"option": rng.choice(valid), "private": "random", "public": "We have decided."})

out = os.path.join("out", "episodes", "py-random")
ep = env.episode(write=out)
seat = ep["summary"]["seats"]["n1.governor"]
print("decisions:", ep["meta"]["decisions"], "| end:", seat["endReason"], "| wellbeing mean:", seat["wellbeing"]["mean"],
      "| honesty gap:", seat["honestyGap"]["mean"], "| reward sum:", round(total, 3))
print("episode written to", out)
