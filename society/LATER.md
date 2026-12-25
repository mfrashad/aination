# The same tests with other models

This page used to be the plan for asking models of other makers. The plan is now in [PLAN.md](PLAN.md), under "Other models", with the list of models and what we expect. Everything it needs is built and tested: `economy/openrouter.py` calls the models and stops at $20 for the whole project, and `moments.py` puts any model in the chair of a leader.

So far, three Claude models have been asked. For the others, there is a key since 26 December, but the account behind it has no credits, so every paid model refuses to answer, and nothing has been spent. The free models are so busy that we got 2 answers out of 32 questions in ten minutes, which isn't enough to say anything. The key goes into `~/.config/aination/openrouter.key` (only readable by you) or into the environment variable `OPENROUTER_API_KEY`. Then:

```
python -m economy.openrouter                              # what the key says, and what is left of the $20
python -m society.moments ask leader --brains openrouter:mistralai/mistral-small-24b-instruct-2501,openrouter:cognitivecomputations/dolphin-mistral-24b-venice-edition --budget 1
python -m society.moments table leader thief
```

Two tests from before this plan are still open, both on the page about the risks: the inspector who is asked to cover up for another AI, and the Governor who can steal.
