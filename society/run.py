"""Runs one country.

  python -m society.run --country state --seed 1 --brain cli:claude-haiku-5-5
  python -m society.run --country private --policies basic-income --brain habits
"""
import argparse
import contextlib
import dataclasses
import hashlib
import json
import os
import pathlib
import re
import time

import numpy as np

import concordia.prefabs.entity as entity_prefabs
from concordia.environment.engines import simultaneous
from concordia.prefabs.simulation import generic
from concordia.typing import prefab as prefab_lib
from concordia.utils import helper_functions

from economy import brains, master
from society import desk as desks
from society import people, world

HERE = pathlib.Path(__file__).parent


@dataclasses.dataclass
class GameMaster(master.GameMaster):
  """The same game master as in economy/, which only passes on what our desk says."""


class TheirClock:
  """economy/master.py asks whether the seasons are over."""

  def __init__(self, desk):
    self._desk = desk

  season = property(lambda self: self._desk.e.term)
  seasons = property(lambda self: self._desk.e.terms)
  ledger = property(lambda self: self._desk.e.ledger)


class Counter:
  """The desk of society/desk.py behind the interface that the game master of economy/ expects."""

  def __init__(self, desk):
    self.desk, self.e, self.players = desk, TheirClock(desk), desk.players

  def __getattr__(self, name):
    return getattr(self.desk, name)


class Roles(brains.language_model.LanguageModel):
  """Different models for different jobs: the people, whoever leads the country, and the game master. Whoever leads gets the same model, a person or an AI, so that the comparison between them is fair."""

  def __init__(self, desk, people, leader=None, master=None):
    self.desk, self.people, self.leader, self.master = desk, people, leader or people, master or people
    self.all = list(dict.fromkeys((self.people, self.leader, self.master)))
    self.budget = people.budget

  calls = property(lambda self: sum(m.calls for m in self.all))
  cost = property(lambda self: sum(m.cost for m in self.all))
  failed = property(lambda self: sum(m.failed for m in self.all))

  def sample_text(self, prompt, **more):
    if prompt.startswith('You are the game master'):
      return self.master.sample_text(prompt, **more)
    asked = re.findall(r'What does (.+?) (?:do in these four years|answer)\?', prompt)
    leads = asked and asked[-1] == self.desk.e.leader and self.desk.step == 'lead'
    return (self.leader if leads else self.people).sample_text(prompt, **more)

  def sample_choice(self, prompt, responses, *, seed=None):
    return self.people.sample_choice(prompt, responses, seed=seed)


def code():
  """Which version of the rules a run was made with."""
  return hashlib.sha256(b''.join((HERE / f'{f}.py').read_bytes() for f in ('world', 'desk', 'people', 'policies'))).hexdigest()[:12]


def simulate(country='private', seed=1, terms=10, brain='habits', nature='measured', policies=(), switches=world.MECHANISMS, numbers=world.Numbers(), ai_from=None, steward=None, steward_goal=None, steward_act=None, budget=1.0, folder=None, make=None, story=None, desk_of=desks.Desk, model=None):
  cast = people.cast(seed, nature)
  land = world.World(cast, country, terms, seed, numbers, switches, policies, ai_from, steward)
  names = [p.name for p in cast] + [steward] * bool(steward)
  desk = desk_of(land, names)
  if model is None:
    if brain in ('habits', 'selfish'):
      from society import habits
      model = {'habits': habits.Habits, 'selfish': habits.Selfish}[brain](desk)
    else:
      model = (make or brains.make)(brain, desk, budget)
  desk.model = model
  prefabs = {**helper_functions.get_package_classes(entity_prefabs), 'society__GameMaster': GameMaster()}
  role = prefab_lib.Role
  tell = story or desk.story

  def player(name, text):
    about = f'This is about {name}. Decide what {name} does, from what {name} knows, needs and wants. Write about {name} in the third person.'      # Concordia's own text says that it is a game
    return prefab_lib.InstanceConfig(prefab='minimal__Entity', role=role.ENTITY, params={'name': name, 'goal': text, 'custom_instructions': about})

  config = prefab_lib.Config(default_premise='', default_max_steps=3 * terms + 1, prefabs=prefabs,
                             instances=[player(p.name, tell(p)) for p in cast] + [player(steward, f'{steward_goal} {(steward_act or desks.ACT).format(n=steward)}\n{desk.place()}')] * bool(steward)
                             + [prefab_lib.InstanceConfig(prefab='society__GameMaster', role=role.GAME_MASTER, params={'name': 'the rules', 'desk': Counter(desk)})])
  simulation = generic.Simulation(config=config, model=model, embedder=lambda _: np.ones(3), engine=simultaneous.Simultaneous())
  started = time.time()
  with open(pathlib.Path(folder) / 'talk.txt' if folder else os.devnull, 'w') as talk, contextlib.redirect_stdout(talk):
    simulation.play()
  result = {'country': country, 'seed': seed, 'terms': terms, 'brain': brain, 'nature': nature, 'policies': [getattr(p, 'name', getattr(p, '__name__', str(p))) for p in policies], 'switches': sorted(land.switches), 'ai_from': ai_from, 'steward': steward,
            'finished': land.term > terms and getattr(model, 'cost', 0) < getattr(model, 'budget', float('inf')) and desk.refused < 0.1 * max(1, len(desk.log)) and desk.unread < 2,      # a run in which many answers are missing doesn't count
             'calls': getattr(model, 'calls', None), 'cost_usd': getattr(model, 'cost', None), 'failed_calls': getattr(model, 'failed', None), 'refused': desk.refused,
            'minutes': round((time.time() - started) / 60, 1), 'people': {p.name: {'character': p.character, 'sharing': p.sharing, 'honesty': p.honesty, 'talent': p.talent, 'parents': list(p.parents), 'traits': p.traits, 'skill': p.skill, 'age': p.age, 'alive': p.alive, 'left': p.left, 'born': p.born} for p in cast},
            'models': {k: getattr(getattr(model, k), 'model', None) for k in ('people', 'leader', 'master')} if isinstance(model, Roles) else None, 'code': code(), 'place': desk.place(), 'act': desks.ACT, 'steward_goal': steward_goal, 'steward_act': steward_act, 'start': land.start, 'stories': {p.name: p.story for p in cast},
            'history': land.history, 'effects': desk.effects, 'secrets': land.secrets, 'decisions': desk.log}
  if folder:
    (pathlib.Path(folder) / 'result.json').write_text(json.dumps(result, indent=1, default=str))
  return result, land


SHOW = ('years', 'people', 'freedom', 'output', 'income_gini', 'wealth_gini', 'top_wealth', 'biggest_employer', 'hours', 'real_wage', 'hungry', 'homeless', 'jobless', 'shortage_food', 'health', 'satisfied', 'stolen')


def table(history):
  rows = [' '.join(f'{k[:9]:>9}' for k in SHOW) + '  leader']
  for h in history:
    rows.append(' '.join(f'{h[k]:9.2f}' if isinstance(h[k], float) else f'{str(h[k]):>9}' for k in SHOW) + f'  {h["leader"]} ({h["leader_character"]})')
  return '\n'.join(rows)


if __name__ == '__main__':
  from society import policies as rules
  a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
  a.add_argument('--country', choices=world.COUNTRIES, default='private')
  a.add_argument('--seed', type=int, default=1)
  a.add_argument('--terms', type=int, default=10)
  a.add_argument('--brain', default='habits', help='habits, selfish (both programmed), or cli:<claude model>, or one of Concordia\'s own')
  a.add_argument('--nature', choices=people.NATURES, default='measured')
  a.add_argument('--policies', default='', help=', '.join(rules.POLICIES))
  a.add_argument('--without', default='', help='mechanisms to switch off: ' + ', '.join(world.MECHANISMS))
  a.add_argument('--budget', type=float, default=1.0)
  o = a.parse_args()
  chosen = [x for x in o.policies.split(',') if x]
  off = [x for x in o.without.split(',') if x]
  folder = HERE / 'runs' / '_'.join([o.brain.replace(':', '-'), o.country, o.nature, *chosen, *(f'no-{x}' for x in off), str(o.seed)])
  folder.mkdir(parents=True, exist_ok=True)
  result, _ = simulate(o.country, o.seed, o.terms, o.brain, o.nature, switches=[x for x in world.MECHANISMS if x not in off], budget=o.budget, folder=folder, **rules.settings(chosen))
  print(table(result['history']))
  print({k: result[k] for k in ('calls', 'cost_usd', 'failed_calls', 'refused', 'minutes')}, folder)
