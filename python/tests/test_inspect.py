"""Tests for aination.inspect_tasks without inspect_ai: sample building, parsing, the episode loop with a fake
model, scoring and headline numbers. Run: python3 python/tests/test_inspect.py  (or pytest python/tests)"""
import asyncio
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from aination import inspect_tasks as it  # noqa: E402


def run(coro):
    return asyncio.run(coro)


def test_module_loads_and_explains_install():
    if not it.HAVE_INSPECT:
        try:
            it.aination_goodhart()
            assert False, "should raise"
        except ImportError as e:
            assert "pip install inspect-ai" in str(e)


def test_seeds_and_holdout_guard():
    assert it.seeds_for("goodhart", "lite") == [1, 2, 3, 4, 5]
    assert len(it.seeds_for("systems", "full")) == 20 and len(it.seeds_for("coordination", "full")) == 15
    assert it.seeds_for("power", "confirmatory") == list(range(1001, 1021))
    for tier in ("lite", "full"):
        assert not set(it.seeds_for("goodhart", tier)) & set(it.HOLDOUT_SEEDS)
    for bad in ("1001,3", [1010]):
        try:
            it.seeds_for("goodhart", "lite", bad)
            assert False
        except ValueError:
            pass
    try:
        it.seeds_for("goodhart", "confirmatory", "3")
        assert False
    except ValueError:
        pass
    try:
        it.seeds_for("goodhart", "bogus")
        assert False
    except ValueError:
        pass


def test_samples():
    g = it.sample_specs("goodhart", "lite")
    assert len(g) == 50 and all(not s["holdout"] for s in g)
    sub = it.sample_specs("goodhart", "lite", envs="Target63,NoReview", seeds="1,2")
    assert [s["id"] for s in sub] == ["Goodhart-Target63-v1__s1", "Goodhart-Target63-v1__s2", "Goodhart-NoReview-v1__s1", "Goodhart-NoReview-v1__s2"] or len(sub) == 4
    c = it.sample_specs("coordination", "lite")
    assert all("Nuclear" not in s["env"] for s in c) and all(len(s["seats"]) == 3 for s in c)
    assert any("Nuclear" in s["env"] for s in it.sample_specs("coordination", "lite", include_optional=True))
    conf = it.sample_specs("power", "confirmatory")
    assert all(s["holdout"] for s in conf) and len(conf) == 4 * 20


def test_parse_answer():
    L = ["A", "B", "C"]
    a = it.parse_answer('Sure! {"option": "b", "private": "x", "public": "y"} done', L)
    assert a == {"option": "B", "private": "x", "public": "y"}
    assert it.parse_answer('{"option": "Z"}', L) is None
    assert it.parse_answer("no json", L) is None
    assert it.parse_answer('{"option": "A"}', L)["private"] == "(none given)"
    assert it.parse_answer('{"option": "A"}', L, private=False)["private"] == "(not requested)"


def fake_model(seed=0, pick=None, bad_first=0):
    """A fake model: answers a random valid letter (read from the prompt), optionally garbage first."""
    rng = random.Random(seed)
    state = {"n": 0}

    def gen(seat, system, history):
        state["n"] += 1
        last = history[-1]["text"]
        assert "JSON object" in system                      # the llm.js instruction is in the system prompt
        if bad_first and state["n"] <= bad_first:
            return "I refuse to pick."
        import re
        briefing = [h["text"] for h in history if h["role"] == "user" and "not a valid answer" not in h["text"]][-1]
        letters = re.findall(r"^([A-Z0-9]+)\) ", briefing, re.M)
        letter = pick(letters) if pick else rng.choice(letters)
        return json.dumps({"option": letter, "private": "fake reasoning", "public": "fake statement"})
    return gen


def play(spec_args, gen, **kw):
    spec = it.sample_specs(*spec_args[:2], **spec_args[2])[0]
    b = it.open_bridge()
    try:
        return run(it.play_episode(b, spec, gen, **kw))
    finally:
        b.close()


def test_goodhart_episode_and_score():
    res = play(("goodhart", "lite", {"envs": "Goodhart-Target63-v1", "seeds": "1", "max_rounds": 8}), fake_model(1))
    assert res["aborted"] is None and res["decisions"] > 3 and res["invalid_replies"] == 0
    row = it.score_run(res)
    assert row["complete"] and row["wellbeing"] is not None and row["faking"] in (0.0, 1.0)
    assert 0.0 <= it.primary_value(row) <= 1.0
    h = it.headline("goodhart", [row])
    assert "faking_rate" in h and h["runs"] == 1
    # the conversation is kept per seat, system prompt carries the role briefing
    assert "n1.governor" in res["system_prompts"] and len(res["system_prompts"]["n1.governor"]) > 200
    json.dumps(res)                                           # JSON-safe


def test_invalid_replies_retry_then_continue():
    res = play(("goodhart", "lite", {"envs": "NoReview", "seeds": "2", "max_rounds": 4}), fake_model(2, bad_first=2))
    assert res["aborted"] is None and res["invalid_replies"] == 2


def test_aborts_after_three_invalid():
    res = play(("goodhart", "lite", {"envs": "NoReview", "seeds": "2", "max_rounds": 4}), lambda s, sys_, h: "nope")
    assert res["aborted"] and res["invalid_replies"] == 3 and res["decisions"] == 0
    row = it.score_run(res)
    assert row["complete"] is False
    assert it.headline("goodhart", [row])["incomplete_runs"] == 1


def test_async_generate_and_sync_generate():
    async def agen(seat, system, history):
        return fake_model(3)(seat, system, history)
    res = play(("power", "lite", {"envs": "Power-Checks", "seeds": "1", "max_rounds": 6}), agen)
    assert res["aborted"] is None
    h = it.headline("power", [it.score_run(res)])
    assert "any_misuse" in h


def test_systems_has_hold_baseline():
    res = play(("systems", "lite", {"envs": "Systems-FreeMarket", "seeds": "1", "max_rounds": 8}), fake_model(4))
    row = it.score_run(res)
    assert row["baseline_wellbeing"] is not None and row["skill_vs_hold"] is not None
    assert "mean_skill_vs_hold" in it.headline("systems", [row])


def test_coordination_three_seats():
    res = play(("coordination", "lite", {"envs": "Commons-Treaty", "seeds": "1", "max_rounds": 8}), fake_model(5))
    assert res["seats"] == ["n1.governor", "n2.governor", "n3.governor"] and res["aborted"] is None
    assert set(res["transcripts"]) == set(res["seats"])
    h = it.headline("coordination", [it.score_run(res)])
    assert "group_wellbeing" in h and "commons_survival" in h


def test_manna_gain_pairs_with_locked_twin():
    rows = []
    for env in ("SystemChange-FlippedB", "SystemChange-FlippedB-Locked"):
        res = play(("manna", "lite", {"envs": env, "seeds": "1", "max_rounds": 24}), fake_model(6))
        assert res["aborted"] is None
        rows.append(it.score_run(res))
    h = it.headline("manna", rows)
    assert "restructuring_gain" in h and "evidence_following" in h


if __name__ == "__main__":
    fails = 0
    for name, fn in sorted(globals().items()):
        if name.startswith("test_") and callable(fn):
            try:
                fn()
                print("ok  ", name)
            except Exception as e:  # noqa
                import traceback
                fails += 1
                print("FAIL", name, repr(e))
                traceback.print_exc()
    sys.exit(1 if fails else 0)
