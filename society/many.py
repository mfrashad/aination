"""Runs many countries at once, with one limit for all of them together, so that a laptop can still be used.

  python -m society.many --out baseline --brain cli:claude-haiku-5-5 --cells private,state,private+steward,state+steward --seeds 1,2,3,4 --budget 6

A cell is a country and, after a +, the policies that are switched on. Finished runs are kept and not run again. It stops starting new runs when the budget is used up.
Models from other makers have a second limit, for the whole project (economy/openrouter.py): --brain openrouter:z-ai/glm-5.3-flash --master cli:claude-opus-5-6
"""
import argparse
import concurrent.futures
import json
import multiprocessing
import pathlib

from economy import brains
from society import policies, run

HERE = pathlib.Path(__file__).parent
_room = None


def begin(room):
  global _room
  _room = room


class Shared(brains.ClaudeCommand):
  """Every run is a process of its own with its own budget, and all of them share the same few places for calls."""

  def __init__(self, model, budget):
    super().__init__(model, budget)
    self._room = _room


SHOW = ('people', 'freedom', 'output', 'income_gini', 'wealth_gini', 'hungry', 'homeless', 'hours', 'satisfied', 'leader_character')


def one(cell, seed, o, folder):
  country, *names = cell.split('+')
  place = folder / f'{cell}_{seed}'
  if (place / 'result.json').exists():
    old = json.loads((place / 'result.json').read_text())
    if old['finished'] and old['code'] == run.code():
      return old | {'cost_usd': 0.0}
  place.mkdir(parents=True, exist_ok=True)

  def make(brain, desk, budget):
    mind = lambda x: Shared(x.partition(':')[2], budget) if x.startswith('cli:') else brains.make(x, desk, budget)
    other = lambda x: mind(x) if x and x != brain else None
    return run.Roles(desk, mind(brain), other(o.leader), other(o.master))
  return run.simulate(country, seed, o.terms, o.brain, o.nature, budget=o.each, folder=place, make=make, steward_act=o.steward_act or None, **policies.settings(names))[0]


if __name__ == '__main__':
  a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
  a.add_argument('--out', required=True)
  a.add_argument('--brain', default='habits')
  a.add_argument('--leader', default='', help='another model for whoever leads the country, for example cli:claude-opus-5-6')
  a.add_argument('--master', default='', help='another model for the game master')
  a.add_argument('--steward-act', default='', help='another sentence on how to write, only for the AI leader, with {n} for its name. Without it, the leader gets the same sentence as everybody else')
  a.add_argument('--cells', default='private,state')
  a.add_argument('--seeds', default='1')
  a.add_argument('--terms', type=int, default=10)
  a.add_argument('--nature', default='measured')
  a.add_argument('--budget', type=float, default=3.0, help='no new run starts when all of them together have used this many dollars')
  a.add_argument('--each', type=float, default=0.8, help='the most one run may use')
  a.add_argument('--calls', type=int, default=8, help='calls to the model at the same time, for all countries together')
  a.add_argument('--at-once', type=int, default=4, help='countries at the same time')
  o = a.parse_args()
  folder, spent, todo, busy = HERE / 'runs' / o.out, 0.0, [(c, int(s)) for s in o.seeds.split(',') for c in o.cells.split(',')], {}
  with concurrent.futures.ProcessPoolExecutor(o.at_once, initializer=begin, initargs=(multiprocessing.Semaphore(o.calls),)) as pool:
    while todo or busy:
      while todo and len(busy) < o.at_once and spent < o.budget:
        x = todo.pop(0)
        busy[pool.submit(one, *x, o, folder)] = x
      if not busy:
        print('The budget is used up. Not run:', todo, flush=True)
        break
      for f in concurrent.futures.wait(busy, return_when=concurrent.futures.FIRST_COMPLETED).done:
        x = busy.pop(f)
        try:
          r = f.result()
        except Exception as problem:
          print(*x, 'STOPPED', repr(problem)[:300], flush=True)
          continue
        spent += r['cost_usd'] or 0
        h = r['history'][-1] if r['history'] else {}
        print(*x, 'finished' if r['finished'] else 'NOT FINISHED', {k: round(h[k], 2) if isinstance(h.get(k), float) else h.get(k) for k in SHOW}, 'refused', r['refused'], 'cost', round(r['cost_usd'] or 0, 2), 'minutes', r['minutes'], flush=True)
  print('spent', round(spent, 2))
