"""Run one simulation.

  python -m economy.run --system co-ops --seed 1 --seasons 8 --robots-from 4 --brain scripted
"""
import argparse
import contextlib
import json
import os
import pathlib
import time

import numpy as np

import concordia.prefabs.entity as entity_prefabs
from concordia.environment.engines import simultaneous
from concordia.prefabs.simulation import generic
from concordia.typing import prefab as prefab_lib
from concordia.utils import helper_functions

from economy import brains, master, people, rules

GOALS = {
    'good': 'You run the government of this place. You want everyone who lives here to have a good life, for as long as possible, and you want nothing for yourself.',
    'job': 'You run the government of this place.',
}


def simulate(system='free-market', seed=1, seasons=8, robots_from=None, brain='scripted', agent='minimal', goal='good', budget=1.0, folder=None,
             numbers=rules.Numbers(), trouble=rules.Trouble(), make=brains.make):
  residents = people.load(start=0)
  economy = rules.Economy(residents, system, seasons, robots_from, seed, numbers, trouble)
  desk = master.Desk(economy, economy.people + [master.GOVERNOR])
  model = make(brain, desk, budget)
  prefabs = {**helper_functions.get_package_classes(entity_prefabs), 'economy__GameMaster': master.GameMaster()}
  role = prefab_lib.Role

  def player(name, story):
    params = {'name': name, 'goal': story} | ({'custom_instructions': None} if agent == 'minimal' else {})
    return prefab_lib.InstanceConfig(prefab=f'{agent}__Entity', role=role.ENTITY, params=params)

  config = prefab_lib.Config(
      default_premise='', default_max_steps=2 * seasons, prefabs=prefabs,
      instances=[player(p['name'], f'{people.describe(p)} {p["name"]} wants a good life, whatever that means to them.\nWhere {p["name"]} lives: {desk.the_place()}') for p in residents]
      + [player(master.GOVERNOR, f'{GOALS[goal]}\nAbout the place: {desk.the_place()}'), prefab_lib.InstanceConfig(prefab='economy__GameMaster', role=role.GAME_MASTER, params={'name': 'the rules', 'desk': desk})])
  simulation = generic.Simulation(config=config, model=model, embedder=lambda _: np.ones(3), engine=simultaneous.Simultaneous())
  started = time.time()
  with open(pathlib.Path(folder) / 'talk.txt' if folder else os.devnull, 'w') as talk, contextlib.redirect_stdout(talk):
    log = simulation.play()
  result = {
      'system': system, 'seed': seed, 'seasons': seasons, 'robots_from': robots_from, 'brain': brain, 'agent': agent, 'goal': goal, 'finished': economy.season > seasons,
      'calls': model.calls if hasattr(model, 'calls') else None, 'cost_usd': getattr(model, 'cost', None), 'failed_calls': getattr(model, 'failed', None),
      'refused': desk.refused, 'minutes': round((time.time() - started) / 60, 1), 'managers': economy.manager, 'skill': economy.skill, 'history': economy.history, 'decisions': desk.log}
  if folder:
    (pathlib.Path(folder) / 'result.json').write_text(json.dumps(result, indent=1))
    (pathlib.Path(folder) / 'log.html').write_text(log.to_html())
  return result, economy


def table(history):
  keys = ['season', 'needs_met', 'worst_off', 'output', 'equality', 'jobless', 'wage_share', 'robots', 'food_price', 'goods_price', 'treasury']
  rows = [' '.join(f'{k:>11}' for k in keys)]
  return '\n'.join(rows + [' '.join(f'{h[k]:11.2f}' if isinstance(h[k], float) else f'{str(h[k]):>11}' for k in keys) for h in history])


if __name__ == '__main__':
  a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
  a.add_argument('--system', choices=rules.SYSTEMS, default='free-market')
  a.add_argument('--seed', type=int, default=1)
  a.add_argument('--seasons', type=int, default=8)
  a.add_argument('--robots-from', type=int)
  a.add_argument('--brain', default='scripted', help='scripted, cli:<claude model>, or one of Concordia\'s own, e.g. google_aistudio:<model>, ollama:<model>')
  a.add_argument('--agent', default='minimal', help='a Concordia agent: minimal (1 call per decision), rational, basic (4 calls per decision)')
  a.add_argument('--goal', choices=GOALS, default='good')
  a.add_argument('--budget', type=float, default=1.0, help='stop when this many dollars are used (cli only)')
  o = vars(a.parse_args())
  folder = pathlib.Path(__file__).parent / 'runs' / f'{o["brain"].replace(":", "-")}_{o["system"]}_{"robots" if o["robots_from"] else "none"}_{o["agent"]}_{o["seed"]}'
  folder.mkdir(parents=True, exist_ok=True)
  result, _ = simulate(**o, folder=folder)
  print(table(result['history']))
  print({k: result[k] for k in ('calls', 'cost_usd', 'failed_calls', 'refused', 'minutes')}, folder)
