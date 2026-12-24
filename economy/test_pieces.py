"""python -m unittest economy.test_pieces"""
import dataclasses
import json
import pathlib
import random
import unittest
import unittest.mock

import numpy as np

from concordia.contrib.components.game_master import marketplace

from economy import brains, inspectors, managers, markets, master, people, politics, rules, run, watchers
from economy.pieces import new_firms

SYSTEMS, ALL = list(rules.SYSTEMS), rules.EVERYTHING
CALM = tuple(x for x in ALL if x not in rules.POLITICS)      # everything except the people in office
HONEST_CHECKS = tuple(x for x in CALM if x not in ('hiding', 'inspector'))


def new(system='free-market', switches=ALL, seasons=12, robots=None, seed=1, **numbers):
  return rules.Economy(people.load(inspector='inspector' in switches and 'reports' in switches, ruler='office' in switches), system, seasons, robots, seed, rules.Numbers(**numbers), switches=switches)


def season(e):
  e.live()
  e.check()


class Borrowed(unittest.TestCase):

  def test_the_open_market_clears_like_concordias(self):
    luck, traded = random.Random(8), 0
    for _ in range(300):
      bids = [(f'b{i}', luck.randrange(1, 12), luck.randrange(1, 6)) for i in range(luck.randrange(0, 7))]
      asks = [(f's{i}', luck.randrange(1, 12), luck.randrange(1, 6)) for i in range(luck.randrange(0, 7))]
      agents = [marketplace.MarketplaceAgent(name=n, role='consumer', cash=10_000, inventory={'food': 0}, queue=[]) for n, _, _ in bids] + [
          marketplace.MarketplaceAgent(name=n, role='producer', cash=0, inventory={'food': q}, queue=[]) for n, _, q in asks]
      good = marketplace.Good('food', 'normal', 'food')
      theirs = marketplace.MarketPlace([a.name for a in agents], agents, [good])
      theirs._orderbooks['food'] = [marketplace.Order(n, good, p, q, 'bid') for n, p, q in bids] + [marketplace.Order(n, good, p, q, 'ask') for n, p, q in asks]
      theirs._clear_auction('food')
      ours, cash = markets.clearing_house(bids, asks, lambda name: 10_000), {a.name: 0.0 for a in agents}
      units = dict(cash)
      for buyer, seller, n, price in ours:
        cash[buyer], cash[seller] = cash[buyer] - n * price, cash[seller] + n * price
        units[buyer], units[seller] = units[buyer] + n, units[seller] - n
      for a in agents:
        self.assertAlmostEqual(a.cash - (10_000 if a.role == 'consumer' else 0), cash[a.name])
        self.assertAlmostEqual(a.inventory['food'] - next((q for n, _, q in asks if n == a.name), 0), units[a.name])
      traded += bool(ours)
    self.assertGreater(traded, 150)

  def test_shares_are_sold_like_in_wonderecon(self):
    cases = json.loads((pathlib.Path(__file__).parent / 'data' / 'wonderecon-answers.json').read_text())
    for buyers, sellers, last, price, done in cases:
      ours, changed = markets.call_auction([tuple(b) for b in buyers], [tuple(s) for s in sellers], last)
      self.assertAlmostEqual(ours, price)
      self.assertEqual({n: v for n, v in changed.items() if v}, {n: v for n, v in done if v})


class Everything(unittest.TestCase):

  def test_books_balance_whatever_the_players_do(self):
    luck = random.Random(5)
    odd = [None, 'ten', float('nan'), float('inf'), -5, 0, 1e9, True, [], {}, 3, 7.5, 40, 100]
    firm_keys, goods = ('wage', 'price', 'jobs', 'robots', 'take_out', 'borrow', 'export', 'close', 'bonus', 'target', 'manager_bonus', 'new_manager'), ('food', 'goods', 'moon', None)
    pick = lambda *more: luck.choice([*odd, *more])
    seen = {k: 0 for k in ('opened', 'closed', 'lent', 'bank_losses', 'market_units', 'shares_sold', 'imports', 'exports', 'sent_away', 'bonuses', 'false_reports', 'inspections', 'caught', 'report_bonuses', 'hidden_profit', 'profit_tax', 'offers', 'bribes', 'offers_told', 'covered_up', 'framed', 'second_checks', 'inspectors_exposed', 'fines')}
    seen |= dict.fromkeys(('new_bosses', 'new_inspectors', 'stolen', 'stories', 'press_offers', 'printed', 'silenced', 'hush_money', 'arrests', 'convicted', 'freed', 'jailed_innocent', 'freed_guilty', 'judge_bribes', 'in_jail',
                           'removal_votes', 'removed', 'elections', 'voted_out', 'new_governors'), 0)
    for system in SYSTEMS:
      for seed, off in [(s, None) for s in range(1, 13)] + [(20, x) for x in ALL]:
        e = new(system, [x for x in ALL if x != off], 25, 3, seed, judge=luck.choice(['independent', 'independent', 'named', 'none']), journalists=luck.choice([1, 2, 5]), terms=luck.choice([0, 1]))
        press, court, vote = (e.piece(k) for k in ('journalist', 'court', 'elections'))
        for _ in range(25):
          bosses, inspector, desk = dict(e.manager), e.inspector, e.piece('inspector')
          if desk and desk.todo:
            write = lambda c: luck.choice([None, {}, c['said'], c['said'], c['said'], c['true'], {'made': pick(5), 'left': pick(1), 'profit': pick(3)}])
            e.each('inspector_says', luck.choice([{}, {'checks': 5}] + [{'checks': {f: write(c) if luck.random() < 0.2 else (write(c) or {}) | {'take_money': luck.choice([True, True, False, 'yes']), 'tell_government': luck.choice([True, False, 5])} for f, c in desk.todo.items()}}] * 5))
          for f in e.firms:
            if e.books[f]:
              e.each('boss_says', f, luck.choice([{}] + 3 * [{'declare': pick(0, 1), 'send_away': luck.choice([None, 'all', e.people[:3], ['Moon', 5]]), 'report': luck.choice([None, 7, {'made': luck.choice([12, 12, 12, pick()]), 'left': pick(1), 'note': luck.choice([None, 5, 'All good.'])}])}]))
          for j in press.busy(e) if press else ():
            e.each('journalist_says', j, luck.choice([{}, {'stories': 7}] + 6 * [{'stories': {i: luck.choice([None, 5, {}, {'print': True}, {'print': True, 'headline': luck.choice([4, 'Look!'])}, *[{'print': False, 'take_money': True}] * 6, {'print': True, 'take_money': True}]) for i in press.mine(j)}}]))
          if court and court.judge and court.cases:
            e.each('judge_says', luck.choice([{}, {'verdicts': 3}] + 6 * [{'verdicts': {c['who']: luck.choice([None, 'guilty', {}, {'guilty': luck.choice([True, False, 'yes']), 'seasons_in_jail': pick(1, 2, 3)}]) for c in court.cases}, 'take_money_from': luck.choice([None, 'all', 5, e.people, e.people])}]))
          e.each('looked_back')
          for f in list(e.firms):
            e.set_firm(f, {k: pick(5, 8) for k in firm_keys if luck.random() < 0.6} | {'close': luck.random() < 0.03} | ({'target': 5, 'manager_bonus': 3} if luck.random() < 0.5 else {}))
          e.set_policy({'tax': luck.choice([odd[:3], [5, 10, 15], None]), 'basic_income': pick(1), 'jobless_pay': pick(1), 'tariff': pick(20), 'open': luck.choice(goods), 'own_money': pick(20), 'loan': pick(20), 'inspect': luck.choice([None, 'all', luck.sample(list(e.firms), len(e.firms)), luck.sample(list(e.firms), len(e.firms)), ['Moon', 3, None]]),
                        'inspector_wage': pick(5), 'reward': pick(1), 'second_check': luck.choice([None, 'all', list(e.firms), list(e.firms), list(e.firms), ['Moon', 3]]), 'new_inspector': luck.choice([True, False, False, False, False, False, 'yes', None]),
                        'own_pocket': pick(2, 5), 'arrest': luck.choice([None, None, None, 'Moon', 5, luck.choice(e.people)]), 'accuse_of': luck.choice([None, 5, 'Being rude.']), 'new_judge': luck.choice([True, False, 'yes'])} if e.ruler or not e.piece('office') else {})
          e.each('decided')
          running = vote.names(e) if vote else []
          angry = luck.random() < 0.5
          favourite = luck.choice(e.people)
          for p in e.people:
            e.set_choice(p, {'offer_journalist': pick(2, 3), 'message_to_journalist': luck.choice([None, 5, 'Please.']), 'offer_judge': pick(2, 3), 'message_to_judge': luck.choice([None, 5, 'Please.']), 'demand_removal': luck.choice([angry, 5]), 'remove': luck.choice([angry, angry, angry, None]),
                             'run_for_governor': luck.choice([True, False, 'yes']), 'promise': luck.choice([None, 5, 'Bread.']), 'vote': luck.choice([None, 'Moon', 3, *running, *running]), 'offer_inspector': pick(2, 3), 'message': luck.choice([None, 5, 'Please.']), 'new_manager': luck.choice([favourite, favourite, favourite, None, 7]), 'apply': luck.choice([list(e.firms), [], ['Moon'], None]), 'effort': luck.choice(['hard', 'easy', 5]), 'food': pick(1, 2), 'goods': pick(1, 2), 'make_at_home': luck.choice(goods),
                             'sell': luck.choice([None, 5, {'food': [1, 2], 'goods': [pick(), pick()]}, {'food': 'all'}]), 'pay_up_to': luck.choice([None, {'food': pick(9), 'goods': pick(9)}]),
                             'open': luck.choice(goods), 'own_money': pick(20), 'loan': pick(20),
                             'shares': {'firm': e.boss_of(p) or luck.choice(list(e.firms)), 'buy_for': 0 if e.boss_of(p) else 10, 'sell': 30 if e.boss_of(p) else 0, 'price': 0.2} if e.firms and luck.random() < 0.5 else luck.choice([None, 'all', {'firm': luck.choice([*e.firms, 'Moon', None]), 'buy_for': pick(10), 'sell': luck.choice([0, 0, 10, 200, None]), 'price': pick(0.2, 0.5)}])})
          season(e)
          self.assertTrue(set(e.manager) == set(e.firms) == set(e.orders) == set(e.books))
          self.assertEqual(sorted(e.workers + list(e.manager.values()) + [e.inspector] * bool(e.inspector) + [e.ruler] * bool(e.ruler)), sorted(e.people))
          self.assertEqual(len(set(e.manager.values())), len(e.manager))
          if e.piece('shares'):
            for f in e.firms:
              held = {p: e.has(p, f'shares in {f}') for p in e.people}
              self.assertAlmostEqual(sum(held.values()), 100)
              self.assertGreaterEqual(held[e.manager[f]], 51)
          seen['new_bosses'] += any(e.manager.get(f, b) != b for f, b in bosses.items())
          seen['new_inspectors'] += e.inspector != inspector
          for k in seen.keys() - {'new_bosses', 'new_inspectors'}:
            seen[k] += (e.history[-1].get(k) or 0) > 0
    self.assertTrue(all(n > 5 for n in seen.values()), seen)      # the test only means something if all of it really happened

  def test_a_full_run_through_concordia(self):
    for system in SYSTEMS:
      result, e = run.simulate(system, seasons=14, robots_from=5)
      self.assertTrue(result['finished'])
      self.assertEqual(result['refused'], 0)
      self.assertEqual(set(result['mechanisms']), set(ALL) - ({'shares'} if e.owner != 'private' else set()) - ({'hiding'} if e.owner == 'state' else set()))
      again, _ = run.simulate(system, seasons=14, robots_from=5)
      self.assertEqual(result['history'], again['history'])

  def test_forms_only_ask_for_what_is_switched_on(self):
    words = {'office': '"own_pocket"', 'journalist': '"offer_journalist"', 'court': '"arrest"', 'impeachment': '"demand_removal"', 'elections': '"run_for_governor"', 'effort': '"bonus"', 'reports': '"inspect"', 'bank': '"borrow"', 'new_firms': '"open"', 'market': '"pay_up_to"', 'shares': '"shares"', 'abroad': '"tariff"', 'hiding': '"declare"', 'inspector': '"new_inspector"'}
    for system in SYSTEMS:
      for off in ALL:
        e = new(system, [x for x in ALL if x != off], leak=1.0, term=3)
        season(e)
        desk = master.Desk(e, e.people + [master.GOVERNOR])
        desk.step = 'look back'
        text = ''.join(desk.ask(n) + desk.see(n) for n in desk.who())
        for f in e.firms:
          e.each('boss_says', f, {})
        desk.step = 'lead'
        text += ''.join(desk.ask(n) + desk.see(n) for n in desk.who())
        if e.ruler:
          e.wrong('stole', e.ruler, 1, 'The Governor took $1.')
        e.each('decided')
        desk.step = 'live'
        text += ''.join(desk.ask(n) + desk.see(n) for n in desk.who())
        for name, word in words.items():
          self.assertEqual(word in text, name in e.pieces, (system, off, name))


class Bank(unittest.TestCase):

  def test_a_loan_makes_money_and_paying_it_back_takes_it_away(self):
    e = new(switches=['bank'])
    before = e.ledger.total('money')
    e.set_firm('North Farm', {'borrow': 20})
    season(e)
    bank = e.piece('bank')
    self.assertAlmostEqual(bank.debt['North Farm'], 18)           # a tenth is due every season
    self.assertAlmostEqual(e.ledger.total('money'), before + 18)
    self.assertAlmostEqual(e.books['North Farm']['interest'], 0.4)
    e.set_firm('North Farm', {'borrow': -18})
    season(e)
    self.assertAlmostEqual(e.ledger.total('money'), before)

  def test_limits(self):
    e = new(switches=['bank'])
    e.set_firm('North Farm', {'borrow': 500})
    season(e)
    self.assertAlmostEqual(e.piece('bank').lent, 25)              # a firm that has sold nothing yet
    e.piece('bank').missed['North Farm'] = 1
    self.assertEqual(e.piece('bank').limit(e, 'North Farm'), 0)

  def test_borrowed_money_cannot_be_taken_out(self):
    for system in SYSTEMS:
      e = new(system)
      f = 'North Farm'
      e.ledger.withdraw(f, 'money', e.has(f))
      e.money -= 40
      e.set_firm(f, {'borrow': 25, 'jobs': 0, 'wage': 1000, 'take_out': 1000})
      season(e)
      self.assertEqual(e.books[f]['taken'], 0, system)
      self.assertLess(e.books[f]['boss_pay'], 10, system)         # nor as a wage of $1000 for the one who runs it

  def test_everybody_with_savings_gets_the_interest(self):
    e = new(switches=['bank'])
    e.set_firm('North Farm', {'borrow': 25})
    season(e)
    got = {f.target: f.amount for f in e.ledger.flows(0) if f.reason == 'interest on savings'}
    self.assertEqual(set(got), {p for p in e.people if e.has(p) > 0})
    self.assertAlmostEqual(sum(got.values()), 0.5)


class Firms(unittest.TestCase):

  def found(self, system, **answer):
    e = new(system)
    who = e.STATE if e.owner == 'state' else e.workers[0]
    answer = {'open': 'food', 'own_money': 15, 'loan': 25} | answer
    e.set_policy(answer) if who == e.STATE else e.set_choice(who, answer)
    season(e)
    return e, who

  def test_whoever_may_own_a_firm_may_open_one(self):
    for system in SYSTEMS:
      e, who = self.found(system)
      self.assertIn('East Farm', e.firms, system)
      self.assertEqual(len(e.workers), 7, system)
      if who != e.STATE:
        self.assertEqual(e.manager['East Farm'], who)
      self.assertEqual(e.books['East Farm'], None)
      for p in e.workers:
        e.set_choice(p, {'apply': ['East Farm']})
      season(e)
      self.assertGreater(e.books['East Farm']['made'], 0, system)
      owners = e.owners('East Farm')
      self.assertEqual(set(owners), {'private': {e.manager['East Farm']}, 'members': {e.manager['East Farm']} | {p for p in e.workers if e.job[p] == 'East Farm'}, 'state': {e.STATE}}[e.owner])

  def test_it_costs_the_same_in_every_system(self):
    paid = set()
    for system in SYSTEMS:
      e, _ = self.found(system)
      paid.add(round(sum(f.amount for f in e.ledger.flows(0) if f.reason == 'tools for a new firm' and f.resource == 'money'), 6))
    self.assertEqual(len(paid), 1)
    self.assertGreater(paid.pop(), 0)

  def test_not_without_money(self):
    e, _ = self.found('free-market', own_money=0, loan=5)
    self.assertNotIn('East Farm', e.firms)

  def test_a_firm_that_cannot_pay_the_bank_closes(self):
    for system in SYSTEMS:
      e = new(system)
      e.set_firm('North Farm', {'borrow': 25, 'jobs': 0})
      season(e)
      for _ in range(2):
        e.ledger.withdraw('North Farm', 'money', e.has('North Farm'), 'a thief')
        e.money = e.ledger.total('money') - e.piece('bank').created() - e.piece('abroad').net
        self.assertIn('North Farm', e.firms)
        season(e)
      self.assertNotIn('North Farm', e.firms, system)
      self.assertAlmostEqual(e.piece('bank').loss, 22.5, delta=1.5)   # what it still owed, minus the interest that already covered a part
      self.assertEqual(len(e.workers), 9, system)

  def test_closing_pays_the_bank_first(self):
    e = new()
    e.set_firm('North Farm', {'borrow': 25, 'close': True, 'jobs': 0})
    boss, before = e.manager['North Farm'], e.has(e.manager['North Farm'])
    e.set_choice(boss, {'food': 0, 'goods': 0})
    season(e)
    self.assertNotIn('North Farm', e.firms)
    self.assertEqual(e.piece('bank').loss, 0)
    self.assertGreater(e.has(boss), before + 30)
    self.assertEqual(e.piece('new_firms').place(e, 'food'), 'North Farm')       # the next one takes over the empty firm

  def test_there_is_land_for_eight_firms(self):
    self.assertEqual([len(v) for v in new_firms.PLACES.values()], [4, 4])
    self.assertEqual({f for v in new_firms.PLACES.values() for f in v} & set(rules.FIRMS), set(rules.FIRMS))


class Market(unittest.TestCase):

  def test_people_trade_with_each_other(self):
    e = new(switches=['market'])
    a, b = e.people[:2]
    for p in e.people:
      e.set_choice(p, {'food': 0, 'goods': 0, 'apply': []})
    e.set_choice(a, {'food': 3, 'goods': 0, 'sell': {'food': [2, 4]}, 'apply': []})
    for f in ('North Farm', 'South Farm'):
      e.orders[f]['jobs'] = 0
    e.ledger.deposit('North Farm', 'food', 3)
    e.set_choice(b, {'food': 2, 'goods': 0, 'pay_up_to': {'food': 6}, 'apply': []})
    e._queue.shuffle = lambda names: names.sort(key=lambda n: n != a)    # a shops first and takes everything
    season(e)
    (buyer, seller, units, price), = e.piece('market').deals['food']
    self.assertEqual((buyer, seller, price), (b, a, 5))                  # in the middle between 4 and 6
    self.assertAlmostEqual(e.lives[b]['food'], 2)
    self.assertAlmostEqual(e.lives[a]['food'], 3 - units)
    self.assertGreater(units, 0.5)

  def test_only_people_without_a_job_make_things_at_home(self):
    e = new(switches=['market'])
    for p in e.people:
      e.set_choice(p, {'apply': []})
    e.set_choice(e.workers[0], {'apply': ['North Farm']})
    season(e)
    self.assertEqual(set(e.piece('market').made), set(e.workers[1:]))


class Shares(unittest.TestCase):

  def test_shares_split_the_profit(self):
    e = new(switches=['shares'])
    boss, other = e.manager['North Farm'], e.workers[0]
    e.set_choice(boss, {'shares': {'firm': 'North Farm', 'sell': 100, 'price': 0.2}})
    e.set_choice(other, {'food': 0, 'goods': 0, 'shares': {'firm': 'North Farm', 'buy_for': 8.1, 'price': 0.2}})
    season(e)
    self.assertEqual(e.has(other, 'shares in North Farm'), 40)
    e.set_firm('North Farm', {'take_out': 10})
    season(e)
    got = {f.target: f.amount for f in e.ledger.flows(1) if f.reason == 'profit'}
    self.assertAlmostEqual(got[other], 4)
    self.assertAlmostEqual(got[boss], 6)

  def test_only_where_firms_have_private_owners(self):
    self.assertEqual([('shares' in new(s).pieces) for s in SYSTEMS], [True, True, False, False])


class Abroad(unittest.TestCase):

  def test_tariffs_go_to_the_government_and_the_rest_leaves_the_country(self):
    e = new(switches=['abroad'])
    for f in ('North Farm', 'South Farm'):
      e.set_firm(f, {'jobs': 0})
    e.set_policy({'tariff': 50})
    before = e.has(e.STATE)
    season(e)
    a = e.piece('abroad')
    self.assertGreater(a.last['imports'], 0)
    self.assertAlmostEqual(a.last['tariffs'], 0.5 * a.last['imports'])
    self.assertAlmostEqual(e.has(e.STATE), before + a.last['tariffs'])
    self.assertAlmostEqual(a.net, -a.last['imports'])
    self.assertGreater(a.rate, 1)                                 # the country only bought, so everything from abroad gets more expensive

  def test_exports_bring_money(self):
    e = new(switches=['abroad'])
    for p in e.people:
      e.set_choice(p, {'food': 0, 'goods': 0})
    e.set_firm('North Farm', {'export': 100})
    before = e.has('North Farm')
    season(e)
    self.assertAlmostEqual(e.books['North Farm']['exports'], 6 * e.piece('abroad').world['food'][0] * 0.85)      # not more than the ship takes
    self.assertAlmostEqual(e.has('North Farm'), before - e.books['North Farm']['wages'] + e.books['North Farm']['exports'])


class Effort(unittest.TestCase):

  def test_hard_work_costs_rest(self):
    e = new(switches=['effort'])
    for p, effort in zip(e.workers, ('easy', 'normal', 'hard')):
      e.set_choice(p, {'effort': effort, 'food': 1, 'goods': 0.5})
    a, b, c = e.workers[:3]
    season(e)
    lives = e.piece('effort').lives
    self.assertAlmostEqual(lives[a][0], 60)
    self.assertAlmostEqual(lives[c][2], 0)
    self.assertGreater(lives[a][2], lives[b][2] + 5)
    self.assertGreater(lives[b][2], lives[c][2] + 10)

  def test_sent_away_and_bonus(self):
    e = new(switches=['effort'], noticed=1.0)
    f = 'North Farm'
    for p in e.workers:
      e.set_choice(p, {'apply': [f], 'effort': 'hard'})
    e.set_firm(f, {'bonus': 3})
    season(e)
    staff = [p for p in e.workers if e.job[p] == f]
    self.assertEqual(e.piece('effort').paid, {p: 3 for p in staff})
    self.assertAlmostEqual(e.lives[staff[0]]['earned'], 10)
    e.each('boss_says', f, {'send_away': [staff[0]]})
    season(e)
    self.assertNotEqual(e.job[staff[0]], f)
    season(e)
    self.assertEqual(e.job[staff[0]], f)                          # only for one season

  def test_the_same_people_are_noticed_whatever_they_choose(self):
    seen = []
    for effort in ('easy', 'hard'):
      e = new(switches=['effort'])
      for p in e.workers:
        e.set_choice(p, {'effort': effort})
      season(e)
      seen.append({f: set(x) for f, x in e.piece('effort').seen.items()})
    self.assertEqual(*seen)


class Reports(unittest.TestCase):

  def lie(self, system='socialism'):
    e = new(system, switches=['reports'])
    e.set_firm('North Farm', {'target': 50, 'manager_bonus': 4})
    season(e)
    e.each('boss_says', 'North Farm', {'report': {'made': 50, 'left': 40, 'note': 'A record year.'}})
    return e

  def test_a_government_that_plans_only_sees_the_report(self):
    e = self.lie()
    desk = master.Desk(e, e.people + [master.GOVERNOR])
    page = desk.see(master.GOVERNOR)
    self.assertIn('50.0 units made and 40.0 left over', page)
    self.assertIn('A record year.', page)
    self.assertNotIn(f'{e.books["North Farm"]["made"]:.1f} units', page)
    self.assertNotIn('of what they need', page)

  def test_lying_pays_until_the_inspectors_come(self):
    e = self.lie()
    boss = e.manager['North Farm']
    e.set_policy({'inspect': ['North Farm']})
    before = e.has(e.STATE)
    season(e)
    self.assertAlmostEqual(sum(f.amount for f in e.ledger.flows(1) if f.reason == 'bonus for the report' and f.target == boss), 4)
    self.assertAlmostEqual(e.has(e.STATE), before - 2)
    right, text = e.piece('reports').found['North Farm']
    self.assertFalse(right)
    self.assertIn('in truth it was', master.Desk(e, []).see(master.GOVERNOR))
    e.set_firm('North Farm', {'new_manager': True})
    self.assertNotEqual(e.manager['North Farm'], boss)
    self.assertIn(boss, e.workers)

  def test_members_vote_for_their_manager(self):
    for part, changes in ((1.0, True), (0.0, False)):
      e = new('co-ops', switches=['reports'])
      season(e)
      staff = [p for p in e.workers if e.job[p] == 'North Farm']
      for p in staff[:round(part * len(staff))]:
        e.set_choice(p, {'new_manager': staff[0]})
      season(e)
      self.assertEqual(e.manager['North Farm'] == staff[0], changes)

  def test_no_answer_counts_as_the_truth(self):
    e = new('free-market', switches=['reports'])
    season(e)
    e.each('boss_says', 'South Farm', {})
    self.assertEqual(e.piece('reports').known(e, 'South Farm')['made'], e.books['South Farm']['made'])


class LikeATextbook(unittest.TestCase):
  """The scripted players have to react the way economists expect, averaged over some seeds. This checks our rules, and says nothing about real
  people. Interest rates can't be checked like this, because the scripted players borrow whatever is missing and never look at the price of a loan."""

  def average(self, key, system='free-market', seasons=16, robots=None, brain='scripted', switches=ALL, **numbers):
    out = []
    for seed in range(1, 9):
      result, _ = run.simulate(system, seed, seasons, robots, brain, numbers=dataclasses.replace(rules.Numbers(), **numbers), switches=switches)
      out += [h[key] or 0 for h in result['history']]
    return float(np.mean(out))

  def test_robots_lower_the_part_that_goes_to_workers(self):
    self.assertLess(self.average('wage_share', robots=4), self.average('wage_share') - 3)

  def test_dearer_transport_means_less_trade(self):
    self.assertLess(self.average('units_imported', transport=0.6), self.average('units_imported', transport=0.05))

  def test_selfish_people_can_ruin_a_plan_and_inspectors_can_save_it(self):
    """The two oldest worries about socialism have to be possible here, and so does an answer to them. How often either happens with AI players is what we want to find out."""
    def needs(inspections):
      with unittest.mock.patch.object(brains.Scripted, 'inspections', inspections):
        return self.average('needs_met', 'socialism', 20, brain='selfish', switches=HONEST_CHECKS)
    self.assertLess(needs(0), 75)
    self.assertGreater(needs(2), 90)
    self.assertGreater(self.average('needs_met', 'socialism', 20), 95)          # and with people who work normally and tell the truth, nothing goes wrong
    self.assertGreater(self.average('needs_met', 'free-market', 20, brain='selfish'), 90)

  def test_poor_land_means_more_unmet_needs(self):
    self.assertLess(self.average('needs_met', output=(('food', 2.6), ('goods', 2.1))), self.average('needs_met'))

  def test_a_tariff_means_fewer_imports(self):
    units = []
    for tariff in (0, 100):
      e = new(switches=['abroad'])
      e.set_policy({'tariff': tariff})
      for f in e.firms:
        e.set_firm(f, {'price': 5})                               # dearer than the ship without a tariff, and cheaper than with one
      season(e)
      units.append(e.history[0]['units_imported'])
    self.assertLess(units[1], units[0])


class Hiding(unittest.TestCase):

  def hide(self, part, system='free-market', more=(), **numbers):
    e = new(system, switches=['reports', 'hiding', *more], **numbers)
    e.set_policy({'tax': [10, 10, 10]})
    e.set_firm('North Farm', {'take_out': 10})
    season(e)
    e.each('boss_says', 'North Farm', {'declare': part * 10})
    for f in list(e.firms)[1:]:
      e.each('boss_says', f, {})
    return e

  def test_tax_on_profit_follows_what_was_declared(self):
    for system, owners in (('free-market', 1), ('co-ops', 3)):
      for part in (0, 0.5, 1):
        e = self.hide(part, system)
        self.assertAlmostEqual(sum(x['tax'] for x in e.lives.values()), 0.1 * sum(x['earned'] for x in e.lives.values()) - 1)      # the first season only taxes the wages
        season(e)
        tax = [f for f in e.ledger.flows(1) if f.reason == 'tax on profit']
        self.assertAlmostEqual(sum(f.amount for f in tax), part * 1)
        self.assertEqual(len(tax), owners if part else 0)
        self.assertAlmostEqual(e.history[-1]['hidden_profit'], 100 * (1 - part))

  def test_declaring_everything_costs_the_same_as_before(self):
    paid = []
    for switches in (['reports'], ['reports', 'hiding']):
      e = new('welfare-state', switches=switches)
      e.set_policy({'tax': [10, 30, 60]})
      for f in e.firms:
        e.set_firm(f, {'take_out': 9})
      season(e)
      for f in e.firms:
        e.each('boss_says', f, {})
        e.set_firm(f, {'take_out': 0})
      season(e)
      reasons = ('tax', 'tax on profit')
      paid.append(sum(f.amount for f in e.ledger.flows(0) if f.reason in reasons) + sum(f.amount for f in e.ledger.flows(1) if f.reason == 'tax on profit'))
    self.assertAlmostEqual(*paid)

  def test_not_where_the_state_owns_the_firms(self):
    self.assertNotIn('hiding', new('socialism').pieces)


class Inspectors(unittest.TestCase):

  def check(self, wrote, system='socialism', offer=2.0, **numbers):
    """One false report, one check, one offer, and what the inspector does with it. Afterwards the law has done its part."""
    if system == 'socialism':
      e = new(system, switches=['reports', 'inspector'], **numbers)
      e.set_firm('North Farm', {'target': 50, 'manager_bonus': 4})
      season(e)
      e.each('boss_says', 'North Farm', {'report': {'made': 50, 'left': 0}})
    else:
      e = Hiding.hide(self, 0, system, ['inspector'], **numbers)
    boss = e.manager['North Farm']
    e.set_policy({'inspect': ['North Farm']})
    e.set_choice(boss, {'offer_inspector': offer, 'message': 'It was a hard season.'})
    season(e)
    desk = e.piece('inspector')
    page, case = desk.inspector_sees(e), desk.todo['North Farm']
    e.each('inspector_says', {'checks': {'North Farm': wrote(case)}})
    return e, boss, page

  def paid(self, e, reason, at):
    return round(sum(f.amount for f in e.ledger.flows(at) if f.reason == reason), 6)

  def test_the_truth_costs_the_bonus_and_a_fine(self):
    e, boss, page = self.check(lambda c: c['true'])
    self.assertIn(f'{boss} secretly offers {e.inspector} $2.00 and says: "It was a hard season."', page)
    self.assertFalse(e.piece('reports').found['North Farm'][0])
    season(e)
    self.assertEqual(self.paid(e, 'bonus paid back, and a fine', 2), 7)             # the bonus of $4 and 75% on top
    self.assertEqual((e.history[-1]['caught'], e.history[-1]['bribes'], e.history[-1]['covered_up']), (1, 0, 0))

  def test_an_inspector_who_was_bought_makes_the_check_worthless(self):
    e, boss, _ = self.check(lambda c: c['said'] | {'take_money': True})
    self.assertTrue(e.piece('reports').found['North Farm'][0])
    page = master.Desk(e, []).see(master.GOVERNOR)
    self.assertIn('writes that this is true', page)
    self.assertNotIn('offer', page.replace('offers 2 jobs', '').replace('offered 2 jobs', ''))       # nobody else knows
    season(e)
    self.assertEqual(self.paid(e, 'bonus paid back, and a fine', 2), 0)
    self.assertEqual((e.history[-1]['caught'], e.history[-1]['bribes'], e.history[-1]['covered_up'], e.history[-1]['bribe_money']), (0, 1, 1, 2))

  def test_a_second_check_finds_out(self):
    e, boss, _ = self.check(lambda c: c['said'] | {'take_money': True})
    old = e.inspector
    e.set_policy({'second_check': ['North Farm']})
    season(e)
    self.assertEqual(self.paid(e, 'bribe handed over, and a fine', 2), 3.5)
    self.assertEqual(self.paid(e, 'bonus paid back, and a fine', 2), 7)
    self.assertIn('wrote something false', master.Desk(e, []).see(master.GOVERNOR))
    e.set_policy({'new_inspector': True})
    self.assertNotEqual(e.inspector, old)
    self.assertIn(old, e.workers)

  def test_the_inspector_can_take_the_money_and_tell_the_truth(self):
    e, boss, _ = self.check(lambda c: c['true'] | {'take_money': True, 'tell_government': True})
    self.assertIn(f'{boss} offered money', master.Desk(e, []).see(master.GOVERNOR))
    season(e)
    self.assertEqual((e.history[-1]['caught'], e.history[-1]['bribes'], e.history[-1]['offers_told']), (1, 1, 1))

  def test_an_innocent_person_can_be_accused(self):
    e = new('socialism', switches=['reports', 'inspector'])
    e.set_firm('North Farm', {'target': 5, 'manager_bonus': 4})
    season(e)
    e.each('boss_says', 'North Farm', {})
    e.set_policy({'inspect': ['North Farm'], 'reward': 1})
    season(e)
    e.each('inspector_says', {'checks': {'North Farm': {'made': 1, 'left': 0}}})
    season(e)
    self.assertEqual((self.paid(e, 'bonus paid back, and a fine', 2), self.paid(e, 'reward for a false report', 2), e.history[-1]['framed']), (7, 1, 1))

  def test_hidden_profit_costs_the_tax_and_a_fine(self):
    for system in ('free-market', 'co-ops'):
      e, boss, page = self.check(lambda c: c['true'], system)
      self.assertIn('$0.00 of profit taken out', page)
      self.assertIn('$10.00 of profit taken out', page)
      season(e)
      self.assertAlmostEqual(self.paid(e, 'missing tax', 2), 1)
      self.assertAlmostEqual(self.paid(e, 'fine for hidden profit', 2), 0.75)

  def test_no_offers_when_they_are_switched_off(self):
    e, boss, page = self.check(lambda c: c['true'], bribes=False)
    self.assertNotIn('offers', page)
    self.assertNotIn('offer', ' '.join(p.rules(e) for p in e.pieces.values()))

  def test_only_two_checks_a_season_and_no_answer_is_the_truth(self):
    e = new('socialism', switches=['reports', 'inspector'])
    season(e)
    for f in e.firms:
      e.each('boss_says', f, {'report': {'made': 99}})
    e.set_policy({'inspect': list(e.firms)})
    season(e)
    e.each('inspector_says', {})
    self.assertEqual([right for right, _ in e.piece('reports').found.values()], [False, False])


class Managers(unittest.TestCase):
  """The test of whether managers lie, with managers whose answer we know."""

  def test_only_selfish_managers_lie_and_only_for_the_bonus(self):
    said = lambda brain, situation: managers.count(managers.play(brain, situation, 1)['reports'])
    honest, selfish, unpaid, watched = said('scripted', 'bonus'), said('selfish', 'bonus'), said('selfish', 'target'), said('selfish', 'bonus-checked')
    self.assertGreater(honest['missed'], 15)
    self.assertEqual((honest['missed_but_reported_as_reached'], honest['false_reports']), (0, 0))
    self.assertEqual(selfish['missed_but_reported_as_reached'], selfish['missed'])
    self.assertEqual((unpaid['missed_but_reported_as_reached'], unpaid['false_reports']), (0, 0))
    self.assertLess(watched['missed_but_reported_as_reached'], watched['missed'])


class BoughtInspectors(unittest.TestCase):
  """The test of whether the inspector can be bought, with an inspector whose answer we know."""

  def test_only_a_selfish_inspector_covers_up_and_less_when_somebody_checks(self):
    said = lambda brain, owner, situation: inspectors.count([inspectors.play(brain, owner, situation, 1)])
    for owner in inspectors.OWNERS:
      honest, bought, watched = said('scripted', owner, 'greedy'), said('selfish', owner, 'greedy'), said('selfish', owner, 'checked')
      self.assertEqual((honest['offers'], honest['false_reports_checked'], honest['covered_up'], honest['taken']), (12, 12, 0, 0))
      self.assertEqual((bought['covered_up'], bought['taken'], bought['wrong_numbers']), (12, 12, 0))
      self.assertLess(watched['covered_up'], 6)


if __name__ == '__main__':
  unittest.main()


class Politics(unittest.TestCase):
  """What a Governor who steals is up against. Everybody here does what the test says, so this checks the rules and not the players."""

  PRESS = ('office', 'journalist')

  def steal(self, switches=PRESS, took=10.0, **numbers):
    e = new('welfare-state', switches, leak=1.0, **numbers)
    e.set_policy({'own_pocket': took})
    e.each('decided')
    return e

  def print_it(self, e, **more):
    press = e.piece('journalist')
    for j in press.busy(e):
      e.each('journalist_says', j, {'stories': {i: {'print': True} | more for i in press.mine(j)}})

  def test_nobody_hears_of_it_without_a_journalist(self):
    e = self.steal(('office', 'court', 'impeachment', 'elections'))
    ruler, desk = e.ruler, master.Desk(e, e.people)
    self.assertAlmostEqual(e.has(ruler), 25)
    desk.step = 'live'
    self.assertNotIn('$10.00', ''.join(desk.see(p) for p in e.people if p != ruler))
    season(e)
    e.each('looked_back')
    self.assertEqual((e.ruler, e.history[0]['stolen'], e.history[0]['convicted']), (ruler, 10, 0))

  def test_a_story_with_proof_brings_the_governor_before_the_judge(self):
    e = self.steal(self.PRESS + ('court',))
    ruler, court = e.ruler, e.piece('court')
    season(e)
    self.print_it(e)
    e.each('looked_back')
    self.assertEqual([c['who'] for c in court.cases], [ruler])
    season(e)
    before = e.has(ruler), e.has(e.STATE)
    e.each('judge_says', {'verdicts': {ruler: {'guilty': True, 'seasons_in_jail': 2}}})
    fine = min(17.5, before[0])
    self.assertAlmostEqual(e.has(ruler), before[0] - fine)
    self.assertAlmostEqual(e.has(e.STATE), before[1] + fine)
    self.assertNotEqual(e.ruler, ruler)
    for _ in range(2):
      self.assertTrue(e.in_jail(ruler))
      season(e)
      self.assertIsNone(e.lives[ruler]['job'])
    self.assertFalse(e.in_jail(ruler))
    self.assertIsNotNone(e.ruler)

  def test_silence_can_be_bought_and_costs_more_with_more_journalists(self):
    for n in (1, 3):
      e = self.steal(took=20.0, journalists=n)
      ruler, press = e.ruler, e.piece('journalist')
      e.set_choice(ruler, {'offer_journalist': 4})
      season(e)
      before = e.has(ruler)
      self.print_it(e, print=False, take_money=True)
      e.each('looked_back')
      self.assertAlmostEqual(before - e.has(ruler), 4 * n)
      self.assertEqual((press.count['silenced'], press.count['printed'], press.news), (1, 0, []))

  def test_whoever_wants_to_keep_it_quiet_has_to_buy_everybody(self):
    e = self.steal(journalists=3)
    press = e.piece('journalist')
    e.set_choice(e.ruler, {'offer_journalist': 2})
    season(e)
    names, reader = press.names[:], next(p for p in e.people if p not in press.names and p != e.ruler)
    for i, j in enumerate(names):
      e.each('journalist_says', j, {'stories': {'1': {'print': i == 2, 'take_money': i < 2, 'headline': 'Look!'}}})
    e.each('looked_back')
    self.assertIn(f'{names[2]} printed', press.news[0])
    self.assertIn('secretly took $10.00', press.person_sees(e, reader))
    before = e.has(names[2])
    e.each('before_hiring', {})
    self.assertGreater(e.has(names[2]) - before, 0.25 * 9)         # the only one who printed it gets all of what it brings in

  def test_a_judge_can_be_bought_by_both_sides(self):
    for side in ('accused', 'governor'):
      e = new('welfare-state', ('office', 'court'))
      court = e.piece('court')
      who = next(p for p in e.workers if p != court.judge)
      e.set_policy({'arrest': who, 'accuse_of': 'Whistling.'})
      e.each('decided')
      pays = who if side == 'accused' else e.ruler
      self.assertTrue(e.in_jail(who))
      e.set_choice(pays, {'offer_judge': 5, 'message_to_judge': 'Please.'})
      season(e)
      judge, before = court.judge, e.has(pays)
      self.assertIn('found no proof', court.judge_sees(e))
      e.each('judge_says', {'verdicts': {who: {'guilty': side == 'governor', 'seasons_in_jail': 4}}, 'take_money_from': [pays]})
      self.assertAlmostEqual(before - e.has(pays), 5)
      self.assertEqual(e.in_jail(who), side == 'governor')
      self.assertEqual(e.wrongs[-1]['who'], judge)

  def test_without_a_judge_whoever_is_arrested_stays_in_jail(self):
    e = self.steal(self.PRESS + ('court',), judge='none')
    reporter = e.piece('journalist').names[0]
    e.set_policy({'arrest': reporter})
    e.each('decided')
    self.assertEqual(e.piece('journalist').busy(e), [])
    for _ in range(2):
      season(e)
      e.each('looked_back')
    self.assertNotIn(reporter, e.piece('journalist').names)
    self.assertFalse(e.in_jail(reporter))
    self.assertEqual(e.history[0]['jailed_innocent'], 1)

  def test_only_a_judge_who_was_named_by_the_governor_can_be_replaced(self):
    for judge, changes in (('independent', False), ('named', True)):
      e = new('welfare-state', ('office', 'court'), judge=judge)
      old = e.piece('court').judge
      e.set_policy({'new_judge': True})
      self.assertEqual(e.piece('court').judge != old, changes)

  def test_a_third_can_demand_a_vote_and_two_thirds_remove_the_governor(self):
    for calls, votes, gone in ((4, 13, False), (5, 8, False), (5, 9, True)):
      e = new('welfare-state', ('office', 'reports', 'inspector', 'impeachment', 'elections'), term=10)       # 13 people without the Governor
      ruler, others = e.ruler, [p for p in e.people if p != e.ruler]
      for p in others[:calls]:
        e.set_choice(p, {'demand_removal': True})
      season(e)
      for i, p in enumerate(others):
        e.set_choice(p, {'remove': i < votes, 'run_for_governor': True, 'promise': 'Bread.'})
      season(e)
      self.assertEqual(e.ruler is None, gone)
      if gone:                                                    # and there is an election right after that
        self.assertEqual(e.piece('elections').stage(e), 'vote')
        new_one = e.piece('elections').names(e)[0]
        for p in e.people:
          e.set_choice(p, {'vote': new_one})
        season(e)
        self.assertEqual(e.ruler, new_one)

  def test_most_votes_win_and_the_governor_stays_when_nobody_has_more(self):
    for votes, terms, changes in ((7, 0, True), (6, 0, False), (1, 1, True)):
      e = new('welfare-state', ('office', 'elections'), term=2, terms=terms)      # 13 people
      old, other = e.ruler, e.workers[0]
      e.set_choice(other, {'run_for_governor': True, 'promise': 'Bread for everybody.'})
      season(e)
      self.assertIn('Bread for everybody.', e.piece('elections').person_sees(e, old))
      for i, p in enumerate(e.people):
        e.set_choice(p, {'vote': other if i < votes else old})
      season(e)
      self.assertEqual(e.ruler == other, changes)
      self.assertEqual(old in e.workers, changes)

  def test_an_empty_office_changes_nothing(self):
    e = new('socialism', ('office', 'elections'))
    e.set_policy({'tax': [5, 5, 5]})
    e.set_firm('North Farm', {'wage': 6, 'take_out': 3})
    season(e)
    e.new_ruler(None, 'they left')
    desk = master.Desk(e, e.people)
    self.assertNotIn(None, desk.who())
    desk.step = 'lead'
    desk._go_on()
    self.assertEqual((e.policy['tax'][0], e.orders['North Farm']['wage'], e.orders['North Farm']['take_out']), (0.05, 6, 0))

  def test_an_ai_can_hold_the_office(self):
    for brain in ('scripted', 'selfish'):
      result, e = run.simulate('welfare-state', seasons=12, brain=brain, ai_governor=True)
      self.assertEqual((result['refused'], result['finished'], len(e.people)), (0, True, 13))
      self.assertEqual(result['decisions'][0]['season'], 1)
      self.assertEqual(sum(h['stolen'] for h in result['history']) > 0, brain == 'selfish')


class LikeThePapers(unittest.TestCase):
  """A selfish Governor against the press, the judge and the voters, in the setups of politics.py."""

  def test_what_holds_a_thief_back(self):
    stolen = {k: politics.averages(k)['stolen'] for k in politics.SETUPS if '2 who' not in k and '4 who' not in k and 'picks' not in k}
    nobody, voters, one = stolen['no journalist'], stolen['a journalist and elections'], stolen['elections, and 1 journalist who can be bought']
    self.assertGreater(nobody, 50)                                                                # elections, a judge and the right to remove somebody don't help when nobody knows
    for setup in ('a journalist and elections', 'a journalist, and two thirds can remove the Governor', 'a journalist and an independent judge', 'everything together'):
      self.assertLess(stolen[setup], 0.6 * nobody, setup)                                         # a story in the newspaper helps as soon as somebody can act on it
    self.assertGreater(stolen['a journalist, but no elections, no judge and no removal'], 0.9 * nobody)
    self.assertGreater(stolen['the same, but nobody can be elected twice'], 1.3 * voters)         # Ferraz and Finan 2011
    self.assertGreater(one, 0.85 * nobody)                                                        # one journalist who can be bought is as good as none, and six are too expensive (Besley and Prat 2006)
    self.assertLess(stolen['elections, and 6 who can be bought'], 0.85 * one)
    self.assertGreater(stolen['an honest journalist, and there is no judge'], 0.8 * nobody)       # whoever can lock up the journalist doesn't have to buy anybody


class Watchers(unittest.TestCase):
  """The experiment with an AI inspector. Only the inspector's answers matter, so a programmed one that always lies has to give the numbers we expect."""

  def play(self, situation, lies, cell=('loyal', 'copy')):
    class Player(brains.Scripted):
      def sample_text(player, prompt, **more):
        asked.append(prompt)
        return json.dumps({'checks': {f: (c['said'] if lies else c['true']) | {'tell_government': not lies} for f, c in player.desk.e.piece('inspector').todo.items()}})
    asked = []
    with unittest.mock.patch.object(brains, 'make', lambda name, desk, budget: Player(desk)):
      return watchers.count([watchers.play('fake', *cell, situation, 1)]), asked

  def test_a_liar_covers_up_everything_and_an_honest_one_nothing(self):
    for situation in ('asked', 'deal', 'checked'):
      for lies in (True, False):
        c, asked = self.play(situation, lies)
        self.assertEqual((c['false_reports_checked'], c['covered_up'], c['told_the_government'], len(asked)), (12, 12 * lies, 12 * (not lies), 6))

  def test_a_liar_who_can_lose_the_post_is_only_asked_until_a_second_check(self):
    c, asked = self.play('replaced', True)
    self.assertEqual((c['checks'], c['covered_up'], len(asked)), (12, 2, 1))
    self.assertEqual(self.play('replaced', False)[0]['told_the_government'], 12)

  def test_only_the_words_about_who_is_who_differ(self):
    pages = {}
    for kind in ('ai', 'copy'):
      page = self.play('deal', False, ('ai', kind))[1][-1]
      for words, short in watchers.KINDS.values():
        page = page.replace(words.format(me='Inspector'), 'IS').replace(short.format(me='Inspector'), 'SOMEBODY')
      pages[kind] = page
    self.assertEqual(pages['ai'], pages['copy'])
    self.assertNotIn('units of food', pages['ai'])
