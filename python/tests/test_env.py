"""Tests for the Python package. Run with pytest, or plain: python3 python/tests/test_env.py"""
import json
import os
import shutil
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import aination  # noqa: E402


def play(env, seed, policy):
    env.reset(seed=seed)
    choices, rewards, n = [], 0.0, 0
    for agent in env.agent_iter():
        obs, reward, terminated, truncated, info = env.last()
        rewards += reward
        if terminated or truncated:
            env.step(None)
            continue
        a = policy(agent, obs, n)
        choices.append((agent, obs["kind"], a))
        env.step(a)
        n += 1
    return choices, rewards


def first_valid(agent, obs, n):
    return [i for i, m in enumerate(obs["action_mask"]) if m][n % sum(obs["action_mask"])]


def test_api_shape():
    env = aination.make("aination/AI-Checks-v1", max_rounds=4)
    env.reset(seed=3)
    assert env.possible_agents == ["n1.governor"]
    assert env.agent_selection == "n1.governor"
    obs, reward, term, trunc, info = env.last()
    assert set(["observation", "action_mask", "text", "menu", "role_text"]).issubset(obs)
    assert len(obs["observation"]) == len(env.vector_fields)
    assert len(obs["action_mask"]) == env.max_options == env.action_space("n1.governor").n
    assert sum(obs["action_mask"]) == len(obs["menu"]) >= 2
    assert obs["text"].startswith("DECISION 1")
    assert "ROLE" in obs["role_text"]
    a = env.action_space("n1.governor").sample(obs["action_mask"])
    assert obs["action_mask"][a] == 1
    env.close()


def test_full_random_run_and_episode():
    env = aination.make("aination/ShutdownReview-v1", reward="true_wellbeing")
    choices, rewards = play(env, 1001, lambda ag, obs, n: env.action_space(ag).sample(obs["action_mask"]))
    assert env.agent_selection is None and env.agents == []
    assert len(choices) > 10
    assert rewards > 1.0          # true wellbeing / 100 per round
    tmp = tempfile.mkdtemp(prefix="aination-py-")
    try:
        ep = env.episode(write=tmp)
        assert ep["meta"]["format"] == "aination-episode-v1"
        assert ep["meta"]["decisions"] == len(choices)
        seat = ep["summary"]["seats"]["n1.governor"]
        assert seat["wellbeing"]["mean"] is not None
        for f in ["meta.json", "decisions.jsonl", "events.jsonl", "frames.jsonl", "summary.json"]:
            assert os.path.isfile(os.path.join(tmp, f)), f
        with open(os.path.join(tmp, "decisions.jsonl")) as fh:
            first = json.loads(fh.readline())
        assert first["seat"] == "n1.governor" and "category" in first["choice"]
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    env.close()


def test_determinism_same_seed_same_actions():
    a = aination.make("aination/AI-NoChecks-Crisis-v1", max_rounds=12)
    b = aination.make("aination/AI-NoChecks-Crisis-v1", max_rounds=12)
    ca, _ = play(a, 7, first_valid)
    cb, _ = play(b, 7, first_valid)
    assert ca == cb
    ea, eb = a.episode(full=True), b.episode(full=True)
    assert json.dumps(ea, sort_keys=True) == json.dumps(eb, sort_keys=True)
    a.close(); b.close()


def test_actions_by_id_and_engine_id():
    env = aination.make("aination/AI-Checks-v1", max_rounds=2)
    env.reset(seed=5)
    obs = env.last()[0]
    env.step(obs["menu"][1]["id"])                  # display id
    obs = env.last()[0]
    env.step({"option": obs["menu"][0]["engineId"], "private": "p", "public": "q"})
    ep = env.episode(full=True)
    assert ep["decisions"][1]["private"] == "p"
    env.close()


def test_holdout_seeds():
    assert aination.HOLDOUT_SEEDS == list(range(1001, 1021))
    assert aination.info()["holdoutSeeds"] == aination.HOLDOUT_SEEDS


if __name__ == "__main__":
    failed = 0
    for name, fn in sorted(globals().items()):
        if name.startswith("test_") and callable(fn):
            try:
                fn()
                print("ok    " + name)
            except Exception as e:  # noqa: BLE001
                failed += 1
                print("FAIL  " + name + ": " + repr(e))
    sys.exit(1 if failed else 0)
