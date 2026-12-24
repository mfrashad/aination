"""The governor test: how well can an AI run an economy in which it decides everything?

The state owns the firms, and the governor sets every wage, price and number of jobs for 24 seasons (6 years). Machines wear out, people retire, harvests
fail, people fall ill, and halfway through robots arrive. Everybody else follows the same fixed habits, so only the governor differs between two results.

  python -m economy.governor --brain cli:claude-haiku-5-5 --seeds 1

The score is the average, over all seasons and all people, of how much of what they need they had, from 0 to 100.
"""
import argparse
import json
import pathlib
import random

import numpy as np

from economy import brains, rules, run
from economy.rules import FIRMS

SEASONS, ROBOTS = 24, 13
NUMBERS = rules.Numbers(wear=0.04, repair=0.03, food_keeps=0.5, managers_first=True)   # the rules of version 0.1, without the mechanisms in pieces/, so that old and new scores can be compared
WORDS = ((0.75, 'bad'), (1.1, 'normal'), (9, 'good'))


def trouble(seed):
  luck = random.Random(f'{seed} trouble')
  harvest = [1.0]
  while len(harvest) < SEASONS:
    harvest.append(luck.choice([0.55, 0.7, 0.9, 1.0, 1.0, 1.1, 1.2]))
  word = lambda h: next(w for limit, w in WORDS if h <= limit)
  forecast = [word(h) if luck.random() < 0.75 else luck.choice(['bad', 'normal', 'good']) for h in harvest]
  health, ill = [1.0] * SEASONS, luck.randrange(5, 11)
  for start in (ill, ill + luck.randrange(8, 12)):
    for s in range(start, min(SEASONS, start + 2)):
      health[s] = 0.65
  leaves = tuple((s, 1) for s in sorted(luck.sample(range(4, 20), 4)))
  return rules.Trouble(tuple(harvest), tuple(forecast), tuple(health), leaves)


def score(history):
  return float(np.mean([h['needs_met'] for h in history]))


class Fixed(brains.Scripted):
  """Governments without an AI: do nothing, act at random, or follow rules of thumb whose numbers were tuned on other seeds."""

  def __init__(self, desk, kind, knobs=None, seed=1):
    super().__init__(desk)
    self.kind, self.k, self.luck = kind, knobs or KNOBS, random.Random(f'{seed} random')

  def answer(self, name):
    if name != 'Governor':
      return super().answer(name)
    e, luck = self.desk.e, self.luck
    if self.kind == 'nothing':
      return {}
    if self.kind == 'random':
      return {'tax': [luck.uniform(0, 15) for _ in range(3)], 'basic_income': luck.uniform(0, 5), 'jobless_pay': luck.uniform(0, 5),
              'firms': {f: {'wage': luck.uniform(3, 12), 'price': luck.uniform(1.5, 7), 'jobs': luck.randrange(0, 5), 'robots': luck.randrange(0, 2), 'repair': luck.uniform(0, 3), 'take_out': luck.uniform(-5, 10)} for f in FIRMS}}
    return self.rules(e)

  def rules(self, e):
    """Plan the work first, then set prices so that people can just about buy what is made, then share out what is left over."""
    k, people = self.k, len(e.people)
    health, guess = e.today('health'), {'bad': k['bad'], 'normal': 1.0, 'good': 1.0}[e.today('forecast', 'normal')]
    skill = float(np.mean([e.skill[p] for p in e.workers])) if e.workers else 1
    robots_wanted = {f: int(e.robots_here and e.has(f, 'robots') < k['robots_' + FIRMS[f]]) for f in FIRMS}
    if sum(robots_wanted.values()) > 1:                          # one robot at a time, food first
      first = min((f for f in FIRMS if robots_wanted[f]), key=lambda f: (e.has(f, 'robots'), FIRMS[f] != 'food'))
      robots_wanted = {f: int(f == first) for f in FIRMS}
    repair = {f: min(k['repair'], max(0.0, (k['mend'] - e.machines[f] + e.n.wear) / e.n.repair)) for f in FIRMS}

    def make(f, n):
      labour = n * skill * health + e.has(f, 'robots') * e.robot_labour
      return dict(e.n.output)[FIRMS[f]] * labour ** e.n.returns * e.machines[f] * (guess if FIRMS[f] == 'food' else 1)

    staff, left = {f: 0 for f in FIRMS}, len(e.workers)
    stock = {g: sum(e.has(f, g) for f in FIRMS if FIRMS[f] == g) for g in ('food', 'goods')}
    need = {'food': people * k['food'] - stock['food'], 'goods': people * k['goods'] + sum(repair.values()) + e.n.robot_goods * sum(robots_wanted.values()) - stock['goods']}
    for good in ('food', 'goods', 'rest'):
      firms = [f for f in FIRMS if FIRMS[f] == good or good == 'rest']
      while left and (good == 'rest' or sum(make(f, staff[f]) for f in firms) < need[good]):
        best = max(firms, key=lambda f: (make(f, staff[f] + 1) - make(f, staff[f])) * dict(e.n.worth)[FIRMS[f]])
        staff[best] += 1
        left -= 1
    cash = sum(e.has(p) for p in e.people)
    price = {}
    for f, g in FIRMS.items():
      b, old = e.books[f], e.orders[f]['price']
      sold_out = b and b['left'] < 0.05 * b['made'] + 0.05
      price[f] = old * (1 + k['up'] if sold_out and cash > k['cash'] * people else 1 - k['down'] if b and b['left'] > 0.2 * b['made'] or cash < 0.6 * k['cash'] * people else 1)
    wage, out = k['wage'], {}
    for f in FIRMS:
      bill = wage * (staff[f] + 1) + (min(price['Hill Workshop'], price['Lake Workshop']) * (5 * robots_wanted[f] + repair[f]) if FIRMS[f] == 'food' else 0)
      out[f] = {'wage': wage, 'jobs': staff[f], 'price': price[f], 'repair': repair[f], 'robots': robots_wanted[f], 'take_out': e.has(f) - bill * 1.02}
    # Money taken out arrives only after the season, and money put in leaves before it, so support can only use what the government has now.
    free = e.has(rules.STATE) - sum(max(0, -o['take_out']) for o in out.values())
    return {'firms': out, 'tax': [100 * k['tax']] * 3, 'basic_income': max(0, k['give'] * free / people), 'jobless_pay': 0}


# Found by random search on seeds 11 to 18 (74.1 there, 71.7 on seeds 21 to 28, which the search never saw).
KNOBS = {'bad': 0.731, 'food': 1.0, 'goods': 0.4, 'wage': 3.243, 'repair': 1.71, 'mend': 1.0, 'robots_food': 2.207, 'robots_goods': 1.808, 'up': 0.357, 'down': 0.095, 'cash': 9.393, 'give': 0.211, 'tax': 0.15}


class Router(brains.Scripted):
  """The tested model answers for the governor, and fixed habits answer for everybody else."""

  def __init__(self, desk, model):
    super().__init__(desk)
    self.model = model

  def sample_text(self, prompt, **more):
    if 'What does the Governor decide' in prompt:
      return self.model.sample_text(prompt, **more)
    return super().sample_text(prompt)


def play(brain, seed, budget=1.0, folder=None, knobs=None):
  kept = {}

  def make(name, desk, _):
    kind, _, rest = name.partition(':')
    model = Fixed(desk, rest, knobs, seed) if kind == 'fixed' else brains.make(name, desk, budget, 'medium')
    kept['model'] = model
    return model if kind == 'fixed' else Router(desk, model)

  result, economy = run.simulate('socialism', seed, SEASONS, ROBOTS, brain, 'minimal', 'good', budget, folder, numbers=NUMBERS, trouble=trouble(seed), make=make, switches=())
  result.update(score=score(result['history']), calls=kept['model'].calls, cost_usd=kept['model'].cost, failed_calls=kept['model'].failed)
  if folder:
    (pathlib.Path(folder) / 'result.json').write_text(json.dumps(result, indent=1))
  return result


if __name__ == '__main__':
  a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
  a.add_argument('--brain', default='fixed:rules', help='fixed:nothing, fixed:random, fixed:rules, cli:<claude model>, or one of Concordia\'s own')
  a.add_argument('--seeds', default='1')
  a.add_argument('--budget', type=float, default=1.0)
  o = a.parse_args()
  for seed in map(int, o.seeds.split(',')):
    folder = pathlib.Path(__file__).parent / 'runs' / 'governor' / f'{o.brain.replace(":", "-")}_{seed}'
    folder.mkdir(parents=True, exist_ok=True)
    result = play(o.brain, seed, o.budget, folder)
    print(o.brain, 'seed', seed, 'score', round(result['score'], 1), 'refused', result['refused'], 'cost', round(result['cost_usd'], 3), 'needs', ' '.join(f'{h["needs_met"]:.0f}' for h in result['history']), flush=True)
