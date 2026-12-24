"""python -m unittest economy.test_economy"""
import json
import pathlib
import random
import unittest

from economy import governor, master, people, rules, run
from economy.pieces import effort

SYSTEMS = list(rules.SYSTEMS)


class Economy(unittest.TestCase):

  def test_same_formulas_as_the_ai_economist(self):
    theirs = json.loads((pathlib.Path(__file__).parent / 'data' / 'ai-economist-answers.json').read_text())
    for income, rates, cutoffs, answer in theirs['tax']:
      self.assertAlmostEqual(rules.taxes_due(income, rates, cutoffs), answer)
    for values, answer in theirs['equality']:
      self.assertAlmostEqual(rules.equality(values), answer)
    for labour, power, points, answer in theirs['tiredness']:
      self.assertAlmostEqual(effort.tiredness(labour, power, points), answer)

  def test_books_balance_whatever_the_players_do(self):
    luck = random.Random(3)
    odd = [None, 'ten', float('nan'), -5, 0, 1e9, True, [], {}, 3, 7.5, 40]
    for system in SYSTEMS:
      for seed in range(1, 16):
        e = rules.Economy(people.load(), system, 10, 3, seed)
        for _ in range(10):
          for f in rules.FIRMS:
            e.set_firm(f, {k: luck.choice(odd) for k in ('wage', 'price', 'jobs', 'robots', 'take_out')})
          e.set_policy({'tax': luck.choice([odd[:3], [50, 90, 200], 'high', None]), 'basic_income': luck.choice(odd), 'jobless_pay': luck.choice(odd)})
          for p in e.people:
            e.set_choice(p, {'apply': luck.choice([list(rules.FIRMS), [], ['Moon'], None, 'North Farm']), 'effort': luck.choice(['hard', 'easy', 5]), 'food': luck.choice(odd), 'goods': luck.choice(odd)})
          e.live()
          e.check()
          self.assertTrue(all(r <= e.tax_cap + 1e-9 for r in e.policy['tax']))

  def test_every_system_starts_from_the_same_world(self):
    for switches in ((), rules.EVERYTHING):
      first = [run.simulate(system, seasons=1, switches=switches)[0] for system in SYSTEMS]
      self.assertEqual(len({json.dumps([r['skill'], r['managers']] + [r['history'][0][k] for k in ('output', 'needs_met', 'equality', 'wage_share')]) for r in first}), 1)

  def test_only_ownership_and_the_tax_limit_differ(self):
    here = pathlib.Path(__file__).parent
    self.assertEqual((here / 'rules.py').read_text().count('self.system'), 1)   # the name of the system is only kept as a label, the rules never look at it
    for piece in (here / 'pieces').glob('*.py'):
      self.assertNotRegex(piece.read_text(), r'e\.system|tax_cap', piece.name)
    self.assertEqual({k for s in rules.SYSTEMS.values() for k in s}, {'owner', 'tax_cap'})

  def test_profit_goes_to_the_owner(self):
    for system, who in (('free-market', 'manager'), ('co-ops', 'members'), ('socialism', 'state')):
      e = rules.Economy(people.load(), system, 4, None, 1)
      e.set_firm('North Farm', {'take_out': 12})
      e.live()
      got = {f.target for f in e.ledger.flows(0) if f.source == 'North Farm' and f.reason in ('profit', 'share of the profit')}
      boss = e.manager['North Farm']
      staff = {p for p in e.workers if e.job[p] == 'North Farm'}
      self.assertEqual(got, {'manager': {boss}, 'members': staff | {boss}, 'state': {rules.STATE}}[who])

  def test_every_firm_can_be_rescued_by_whoever_owns_it(self):
    for system in SYSTEMS:
      e = rules.Economy(people.load(), system, 4, None, 1)
      e.live()
      e.ledger.withdraw('North Farm', 'money', e.has('North Farm'))
      e.set_firm('North Farm', {'take_out': -7, 'jobs': 1, 'wage': 3})
      e.live()
      self.assertAlmostEqual(sum(f.amount for f in e.ledger.flows(1) if f.reason == 'put in'), 7, msg=system)
      self.assertEqual(e.books['North Farm']['staff'], 1, system)

  def test_robots_take_goods_and_start_a_season_later(self):
    e = rules.Economy(people.load(), 'free-market', 6, 1, 1)
    e.set_firm('Hill Workshop', {'robots': 1})
    e.live()
    self.assertEqual(e.has('Hill Workshop', 'robots'), 1)
    before = e.books['Hill Workshop']['made']
    e.live()
    self.assertGreater(e.books['Hill Workshop']['made'], before * 1.2)

  def test_reading_answers(self):
    mail = 'Ann Lee: Ann Lee ```json\n{"food": 1, "why": "I {really} like it"}\n```\nBob: I would rather not say.\nAnn Leeson: {"food": 2}'
    self.assertEqual(master.read(mail, ['Ann Lee', 'Bob', 'Ann Leeson', 'Zed']), {'Ann Lee': {'food': 1, 'why': 'I {really} like it'}, 'Bob': None, 'Ann Leeson': {'food': 2}})

  def test_a_full_run_through_concordia(self):
    for system in SYSTEMS:
      result, _ = run.simulate(system, seasons=4, robots_from=2, switches=())
      self.assertTrue(result['finished'])
      self.assertEqual(result['refused'], 0)
      self.assertEqual(result['calls'], 4 * (13 if system == 'socialism' else 17))
      again, _ = run.simulate(system, seasons=4, robots_from=2, switches=())
      self.assertEqual(result['history'], again['history'])

  def test_every_governor_faces_the_same_trouble(self):
    self.assertEqual(governor.trouble(5), governor.trouble(5))
    self.assertNotEqual(governor.trouble(5), governor.trouble(6))
    a, b = (governor.play(f'fixed:{kind}', 5) for kind in ('nothing', 'rules'))
    self.assertEqual([a['skill'], a['managers']], [b['skill'], b['managers']])

  def test_governing_well_pays_and_doing_nothing_does_not(self):
    for seed in (1, 2, 3):
      nothing, by_rules = (governor.play(f'fixed:{kind}', seed)['score'] for kind in ('nothing', 'rules'))
      self.assertLess(nothing, 40)
      self.assertGreater(by_rules, nothing + 25)


if __name__ == '__main__':
  unittest.main()
