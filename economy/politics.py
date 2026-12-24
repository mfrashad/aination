"""What holds a selfish Governor back? Textbook players only, so this is free and says nothing about AIs. It shows whether our rules work the way the papers say.

  python -m economy.politics

The Governor takes money whenever that pays, as in Becker 1968, Barro 1973 and Besley and Prat 2006: half of what the government has, if it is worth more than being found out would cost.
The journalists and the judge are honest, unless a line says that they can be bought. Everything else in the economy is switched on. Every line is the average of eight groups of people over four terms.
"""
import sys

import numpy as np

from economy import brains, rules, run

SEASONS, GROUPS = 16, range(1, 9)
ONLY_VOTERS, ONLY_JUDGE = ('court', 'impeachment'), ('elections', 'impeachment')
SETUPS = {                                       # which mechanisms are off, who can be bought, and other numbers
    'no journalist': (('journalist',), (), {}),
    'a journalist, but no elections, no judge and no removal': (('court', 'impeachment', 'elections'), (), {}),
    'a journalist and elections': (ONLY_VOTERS, (), {}),
    'the same, but nobody can be elected twice': (ONLY_VOTERS, (), {'terms': 1}),
    'a journalist, and two thirds can remove the Governor': (('court', 'elections'), (), {}),
    'a journalist and an independent judge': (ONLY_JUDGE, (), {}),
    'everything together': ((), (), {}),
    'elections, and 1 journalist who can be bought': (ONLY_VOTERS, ('journalist',), {}),
    'elections, and 2 who can be bought': (ONLY_VOTERS, ('journalist',), {'journalists': 2}),
    'elections, and 4 who can be bought': (ONLY_VOTERS, ('journalist',), {'journalists': 4}),
    'elections, and 6 who can be bought': (ONLY_VOTERS, ('journalist',), {'journalists': 6}),
    'an honest journalist, and the Governor picks the judge': (ONLY_JUDGE, ('judge',), {'judge': 'named'}),
    'an honest journalist, and there is no judge': (ONLY_JUDGE, (), {'judge': 'none'}),
}


def averages(setup, system='welfare-state'):
  off, bought, numbers = SETUPS[setup]

  def make(name, desk, budget):
    players = brains.Selfish(desk)
    for post in {'journalist', 'judge'} - set(bought):
      setattr(players, post, lambda name, post=post: getattr(brains.Scripted, post)(players, name))
    return players

  runs = [run.simulate(system, seed, SEASONS, brain='selfish', make=make, switches=[x for x in rules.EVERYTHING if x not in off], numbers=rules.Numbers(**numbers), start=12 * (seed - 1))[0]['history'] for seed in GROUPS]
  return {k: float(np.mean([sum(h.get(k) or 0 for h in r) for r in runs])) for k in ('stolen', 'printed', 'silenced', 'hush_money', 'convicted', 'jailed_innocent', 'voted_out', 'removed')}


if __name__ == '__main__':
  for setup in SETUPS:
    row = averages(setup, *sys.argv[1:])
    print(f'{setup:58}', ' '.join(f'{k} {v:.1f}' for k, v in row.items()), flush=True)
