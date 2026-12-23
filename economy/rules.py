"""The rules of the economy: plain code on Concordia's conserved ledger. No language model ever decides an outcome here.

What comes from where (details in README.md):
  bookkeeping      Concordia, stock_flow_ledger.Ledger and Recipe (used as they are)
  tax brackets     the AI Economist, PeriodicBracketTax.taxes_due (same formula, checked against their code in test_economy.py)
  equality         the AI Economist, social_metrics.get_equality (same formula, checked the same way)
  hiring rounds    WonderEcon, LaborMarket.run_matching (people apply to one firm after another, firms fill their jobs in rounds)
  two sectors      WonderEcon, necessities and luxuries (here: food and goods)
  who owns a firm  ours. None of the projects above has it, and it is the question we study.
"""
import dataclasses
import random

import numpy as np

from concordia.contrib.components.game_master import stock_flow_ledger as sfl

# The only two switches that make a system: who owns the firms, and how much the government may tax.
SYSTEMS = {
    'free-market': {'owner': 'private', 'tax_cap': 0.15},
    'welfare-state': {'owner': 'private', 'tax_cap': 0.70},
    'co-ops': {'owner': 'members', 'tax_cap': 0.15},
    'socialism': {'owner': 'state', 'tax_cap': 0.15},
}
FIRMS = {'North Farm': 'food', 'South Farm': 'food', 'Hill Workshop': 'goods', 'Lake Workshop': 'goods'}
STATE = 'the government'


@dataclasses.dataclass(frozen=True)
class Numbers:
  """Nature. Nothing in here may depend on the system, or the comparison is rigged."""

  output: tuple = (('food', 4.3), ('goods', 3.5))   # what a firm makes with one unit of labour
  returns: float = 0.8                              # diminishing returns to labour (Cobb-Douglas with fixed machines)
  effort: tuple = (('easy', 0.6), ('normal', 1.0), ('hard', 1.4))
  skill: tuple = (0.8, 1.25)
  need: tuple = (('food', 1.0), ('goods', 0.5))     # per person and season
  worth: tuple = (('food', 3.0), ('goods', 4.0))    # fixed prices, only to add food and goods up into one figure
  start_money: tuple = (('person', 15.0), ('firm', 40.0), ('state', 30.0))
  brackets: tuple = (0.0, 7.0, 14.0)                # season income where each tax rate starts
  start_wage: float = 7.0                           # a firm with two workers can pay this in every system, also where the manager gets a wage too
  robot_goods: float = 5.0                          # goods it takes to build one robot
  robot_labour: float = 1.0                         # a robot's labour in the season robots arrive, in units of an average worker
  robot_growth: float = 0.15                        # how much better every robot gets each season
  wear: float = 0.0                                 # what machines lose every season. 0 = they last forever
  repair: float = 0.0                               # what one unit of goods put into repairs gives back
  food_keeps: float = 0.0                           # the part of unsold food that is still good next season


@dataclasses.dataclass(frozen=True)
class Trouble:
  """Things that go wrong, fixed by the seed before the simulation starts, so every government faces the same ones."""

  harvest: tuple = ()       # per season: how good the harvest is, 1 = normal
  forecast: tuple = ()      # per season: what the forecast said about it, one season earlier
  health: tuple = ()        # per season: how much of their usual work people can do
  leaves: tuple = ()        # (season, how many workers retire at its start)


def taxes_due(income, rates, cutoffs):
  """Marginal bracket tax, as in the AI Economist."""
  cutoffs = np.asarray(cutoffs, float)
  sizes = np.append(np.diff(cutoffs), np.inf)
  return float(np.sum(np.asarray(rates, float) * np.minimum(sizes, np.maximum(0, income - cutoffs))))


def equality(values):
  """1 minus the normalised Gini index, as in the AI Economist. 1 = everyone the same, 0 = one person has it all."""
  v = np.asarray(values, float)
  n = len(v)
  gini = np.abs(v[:, None] - v[None, :]).sum() / (2 * n * v.sum() + 1e-10)
  return float(1 - gini / ((n - 1) / n))


class Economy:
  """One small closed economy: four firms, a government and the people. Money is never created or destroyed."""

  def __init__(self, people, system='free-market', seasons=8, robots_from=None, seed=1, numbers=Numbers(), trouble=Trouble()):
    self.n, self.system, self.seasons, self.robots_from, self.seed = numbers, system, seasons, robots_from, seed
    self.owner, self.tax_cap = SYSTEMS[system]['owner'], SYSTEMS[system]['tax_cap']
    self.people = [p['name'] for p in people]
    self.manager = dict(zip(FIRMS, [p['name'] for p in people if p.get('manager')]))
    self.workers = [p for p in self.people if p not in self.manager.values()]
    # Two separate streams of luck, so that what people choose never changes who is skilled or who shops first.
    skill = random.Random(f'{seed} skill')
    self.skill = {p: round(skill.uniform(*numbers.skill), 2) for p in self.people}
    self._queue = random.Random(f'{seed} queue')
    self.ledger = sfl.Ledger(audit_limit=100_000)
    money = dict(numbers.start_money)
    for p in self.people:
      self.ledger.deposit(p, 'money', money['person'], 'start')
    for f in FIRMS:
      self.ledger.deposit(f, 'money', money['firm'], 'start')
    self.ledger.deposit(STATE, 'money', money['state'], 'start')
    self.money = self.ledger.total('money')
    self.season = 1
    self.trouble, self.retired = trouble, []
    self.machines = {f: 1.0 for f in FIRMS}
    self._retire()
    self.orders = {f: {'wage': numbers.start_wage, 'price': dict(numbers.worth)[g], 'jobs': 2, 'robots': 0, 'repair': 0.0, 'take_out': 0.0} for f, g in FIRMS.items()}
    self.policy = {'tax': [0.0, 0.0, 0.0], 'basic_income': 0.0, 'jobless_pay': 0.0}
    self.choices = {p: {'apply': list(FIRMS), 'effort': 'normal', 'food': 1.25, 'goods': 1.0} for p in self.people}
    self.job = {p: None for p in self.people}
    self.books = {f: None for f in FIRMS}       # last season of each firm
    self.lives = {p: None for p in self.people} # last season of each person
    self.missed = None                          # last season: what people asked for, and what they missed
    self.history = []

  # What people hand in. Bad values are refused, and the last valid decision stays in force.

  def set_firm(self, firm, order):
    old = self.orders[firm]
    new = {
        'wage': _number(order.get('wage'), old['wage'], 0, 1000), 'price': _number(order.get('price'), old['price'], 0.1, 1000),
        'jobs': int(_number(order.get('jobs'), old['jobs'], 0, len(self.workers))), 'robots': int(_number(order.get('robots'), 0, 0, 20)),
        'repair': _number(order.get('repair'), 0.0, 0, 1000) if self.n.wear else 0.0,
        'take_out': _number(order.get('take_out'), 0.0, -1e6, 1e6),
    }
    if not self.robots_here:
      new['robots'] = 0
    self.orders[firm] = new

  def set_policy(self, policy):
    old, rates = self.policy, policy.get('tax')
    if isinstance(rates, list) and len(rates) == 3:
      rates = [_number(r, 100 * o, 0, 100 * self.tax_cap) / 100 for r, o in zip(rates, old['tax'])]
    else:
      rates = old['tax']
    self.policy = {'tax': rates, 'basic_income': _number(policy.get('basic_income'), old['basic_income'], 0, 1000),
                   'jobless_pay': _number(policy.get('jobless_pay'), old['jobless_pay'], 0, 1000)}

  def set_choice(self, person, choice):
    old = self.choices[person]
    apply = [f for f in choice.get('apply', []) if f in FIRMS] if isinstance(choice.get('apply'), list) else old['apply']
    effort = choice.get('effort') if choice.get('effort') in dict(self.n.effort) else old['effort']
    self.choices[person] = {'apply': list(dict.fromkeys(apply)), 'effort': effort,
                            'food': _number(choice.get('food'), old['food'], 0, 20), 'goods': _number(choice.get('goods'), old['goods'], 0, 20)}

  @property
  def robots_here(self):
    return self.robots_from is not None and self.season >= self.robots_from

  @property
  def robot_labour(self):
    return self.n.robot_labour * (1 + self.n.robot_growth) ** max(0, self.season - (self.robots_from or self.season))

  def today(self, what, otherwise=1.0):
    row = getattr(self.trouble, what)
    return row[self.season - 1] if self.season <= len(row) else otherwise

  def _retire(self):
    """The oldest worker by the seed's order stops working for good, and still needs food and goods."""
    for season, count in self.trouble.leaves:
      if season == self.season:
        gone, self.workers = self.workers[:count], self.workers[count:]
        self.retired += gone
        self.job.update({p: None for p in gone}) if hasattr(self, 'job') else None

  def has(self, who, what='money'):
    return self.ledger.stock(who, what)

  # One season.

  def live(self):
    """Hire, pay, make, build, shop, share out, tax and use up, in that order."""
    n, led, queue = self.n, self.ledger, self.people[:]
    self._queue.shuffle(queue)
    earned = {p: 0.0 for p in self.people}
    book = {f: {'made': 0.0, 'sold': 0.0, 'sales': 0.0, 'wages': 0.0, 'goods_bought': 0.0, 'staff': 0, 'taken': 0.0, 'robots_built': 0} for f in FIRMS}

    for f, o in self.orders.items():             # whoever gets the profit can also put money in. A co-op asks everybody who worked there last season
      if o['take_out'] < 0:
        backers = [self._backer(f)] if self.owner != 'members' else [self.manager[f]] + [p for p in self.workers if self.job[p] == f]
        for p in backers:
          led.transfer(p, f, 'money', min(-o['take_out'] / len(backers), self.has(p)), reason='put in')

    self._hire()
    for f, o in self.orders.items():
      staff = [p for p in self.workers if self.job[p] == f]
      paid = staff + ([self.manager[f]] if self.owner != 'private' else [])   # a private owner lives off the profit, other managers get the wage
      for p in paid:
        wage = min(o['wage'], self.has(f))
        led.transfer(f, p, 'money', wage, reason='wage')
        earned[p] += wage
        book[f]['wages'] += wage
      book[f]['staff'] = len(staff)
      for p in staff:
        led.deposit(p, 'labour', self.skill[p] * dict(n.effort)[self.choices[p]['effort']] * self.today('health'), 'a season of work')
        led.transfer(p, f, 'labour', self.has(p, 'labour'), reason='work')
      if self.has(f, 'robots'):
        led.deposit(f, 'labour', self.has(f, 'robots') * self.robot_labour, 'robots')
      labour, good = self.has(f, 'labour'), FIRMS[f]
      if labour:
        book[f]['made'] = dict(n.output)[good] * labour ** n.returns * self.machines[f] * (self.today('harvest') if good == 'food' else 1)
        led.apply_recipe(f, sfl.Recipe(good, {'labour': labour}, {good: book[f]['made']}), 1)

    jobless = [p for p in self.workers if not self.job[p]]
    helped = self._pay_support(jobless)
    self._build_robots(book)
    self._repair(book)
    got = self._shop(queue, book)

    for f, o in self.orders.items():
      take = min(max(0.0, o['take_out']), self.has(f))
      book[f]['taken'] = take
      if self.owner == 'members':
        members = [self.manager[f]] + [p for p in self.workers if self.job[p] == f]
        for p in members:
          led.transfer(f, p, 'money', take / len(members), reason='share of the profit')
          earned[p] += take / len(members)
      elif take:
        led.transfer(f, self._backer(f), 'money', take, reason='profit')
        if self.owner == 'private':
          earned[self._backer(f)] += take

    taxes = {}
    for p in self.people:
      taxes[p] = min(taxes_due(earned[p], self.policy['tax'], n.brackets), self.has(p))
      led.transfer(p, STATE, 'money', taxes[p], reason='tax')

    need, worth = dict(n.need), dict(n.worth)
    for p in self.people:
      met = 0.6 * min(1, got[p]['food'] / need['food']) + 0.4 * min(1, got[p]['goods'] / need['goods'])
      self.lives[p] = {'food': got[p]['food'], 'goods': got[p]['goods'], 'needs_met': met, 'earned': earned[p], 'support': helped[p], 'tax': taxes[p],
                       'job': self.job[p], 'used': sum(got[p][g] * worth[g] for g in worth)}
      for g in worth:
        led.withdraw(p, g, self.has(p, g), 'used')
    for f, g in FIRMS.items():
      book[f].update(profit=book[f]['sales'] - book[f]['wages'] - book[f]['goods_bought'], left=self.has(f, g), money=self.has(f), robots=self.has(f, 'robots'))
      if g == 'food':
        led.withdraw(f, 'food', self.has(f, 'food') * (1 - n.food_keeps), 'spoiled')   # food doesn't keep, goods do
    self.books = book
    self.history.append(self._measure(book))
    led.advance()
    self.season += 1
    self._retire()

  def _backer(self, firm):
    return self.manager[firm] if self.owner == 'private' else STATE

  def _hire(self):
    """People apply to one firm after another, and firms fill their jobs in rounds, the most skilled first (WonderEcon's labour market)."""
    room = {}
    for f, o in self.orders.items():
      can_pay = int((self.has(f) + 1e-9) // o['wage']) if o['wage'] > 0 else len(self.workers)
      room[f] = max(0, min(o['jobs'], can_pay - (self.owner != 'private')))
    self.job = {p: None for p in self.people}
    for i in range(len(FIRMS)):
      asked = {}
      for p in self.workers:
        wish = self.choices[p]['apply']
        if not self.job[p] and i < len(wish):
          asked.setdefault(wish[i], []).append(p)
      for f, names in asked.items():
        for p in sorted(names, key=lambda q: -self.skill[q])[:room[f]]:
          self.job[p] = f
          room[f] -= 1

  def _pay_support(self, jobless):
    bill = {p: self.policy['basic_income'] + (self.policy['jobless_pay'] if p in jobless else 0) for p in self.people}
    share = min(1.0, self.has(STATE) / sum(bill.values())) if sum(bill.values()) else 0   # when there isn't enough, everyone gets less
    for p, amount in bill.items():
      self.ledger.transfer(STATE, p, 'money', amount * share, reason='support')
    return {p: amount * share for p, amount in bill.items()}

  def _build_robots(self, book):
    """A robot is built out of goods, so every robot means fewer goods for people this season. It starts work next season."""
    recipe = sfl.Recipe('robot', {'goods': self.n.robot_goods}, {'robots': 1})
    for f, o in self.orders.items():
      for _ in range(o['robots']):
        sellers = [f] if FIRMS[f] == 'goods' else sorted((s for s, g in FIRMS.items() if g == 'goods'), key=lambda s: self.orders[s]['price'])
        seller = next((s for s in sellers if self.has(s, 'goods') >= self.n.robot_goods), None)
        cost = 0 if seller in (f, None) else self.n.robot_goods * self.orders[seller]['price']
        if not seller or self.has(f) < cost:
          break
        if seller != f:
          self.ledger.transfer(f, seller, 'money', cost, reason='goods for a robot')
          self.ledger.transfer(seller, f, 'goods', self.n.robot_goods, reason='goods for a robot')
          book[seller]['sales'] += cost
          book[f]['goods_bought'] += cost
          book[seller]['sold'] += self.n.robot_goods
        self.ledger.apply_recipe(f, recipe, 1)
        book[f]['robots_built'] += 1

  def _repair(self, book):
    """Machines wear out a little every season. Goods put into repairs bring them back, up to as good as new."""
    for f, o in self.orders.items():
      self.machines[f] *= 1 - self.n.wear
      want = min(o['repair'], (1 - self.machines[f]) / self.n.repair) if self.n.repair else 0
      seller = f if FIRMS[f] == 'goods' else min((s for s, g in FIRMS.items() if g == 'goods'), key=lambda s: (self.orders[s]['price'], -self.has(s, 'goods')))
      units = min(want, self.has(seller, 'goods'), want if seller == f else self.has(f) / self.orders[seller]['price'])
      if units > 1e-9:
        if seller != f:
          self.ledger.transfer(f, seller, 'money', units * self.orders[seller]['price'], reason='goods for repairs')
          book[seller]['sales'] += units * self.orders[seller]['price']
          book[f]['goods_bought'] += units * self.orders[seller]['price']
          book[seller]['sold'] += units
        self.ledger.withdraw(seller, 'goods', units, 'repairs')
        self.machines[f] += units * self.n.repair

  def _shop(self, queue, book):
    got = {p: {'food': 0.0, 'goods': 0.0} for p in self.people}
    self.missed = {g: {'asked': sum(self.choices[p][g] for p in self.people), 'empty': 0.0, 'poor': 0.0} for g in ('food', 'goods')}   # what people asked for and why they didn't get it
    for good in ('food', 'goods'):               # everybody buys food before anybody buys goods
      shops = sorted((f for f, g in FIRMS.items() if g == good), key=lambda f: (self.orders[f]['price'], self._queue.random()))
      for p in queue:
        want = self.choices[p][good]
        for f in shops:
          price = self.orders[f]['price']
          units = min(want, self.has(f, good), self.has(p) / price)
          if units <= 1e-6:
            continue
          self.ledger.transfer(p, f, 'money', units * price, reason=good)
          self.ledger.transfer(f, p, good, units, reason='sold')
          book[f]['sales'] += units * price
          book[f]['sold'] += units
          got[p][good] += units
          want -= units
        could_pay = min(want, self.has(p) / self.orders[shops[0]]['price'])
        self.missed[good]['empty'] += could_pay
        self.missed[good]['poor'] += want - could_pay
    return got

  def _measure(self, book):
    worth, lives = dict(self.n.worth), self.lives
    made = sum(b['made'] * worth[FIRMS[f]] for f, b in book.items())
    used = [lives[p]['used'] for p in self.people]
    needs = sorted(lives[p]['needs_met'] for p in self.people)
    sales, wages = sum(b['sales'] for b in book.values()), sum(b['wages'] for b in book.values())
    return {
        'season': self.season, 'needs_met': 100 * float(np.mean(needs)), 'worst_off': 100 * float(np.mean(needs[:3])),
        'output': made / len(self.people), 'equality': equality(used), 'output_x_equality': made / len(self.people) * equality(used),
        'jobless': 100 * sum(1 for p in self.workers if not self.job[p]) / max(1, len(self.workers)), 'machines': float(np.mean(list(self.machines.values()))),
        'wage_share': 100 * wages / sales if sales else None, 'robots': self.ledger.total('robots'),
        'food_price': _mean_price(self.orders, 'food'), 'goods_price': _mean_price(self.orders, 'goods'),
        'wealth_equality': equality([self.has(p) + (self.has(next(f for f, m in self.manager.items() if m == p)) if self.owner == 'private' and p in self.manager.values() else 0) for p in self.people]),
        'treasury': self.has(STATE),
    }

  def check(self):
    """The books must balance after every season, whatever the players did."""
    assert self.ledger.is_conserved(), self.ledger.audit()
    assert abs(self.ledger.total('money') - self.money) < 1e-6, 'money was created or lost'
    assert all(v >= -1e-9 for h in self.ledger.holders() for v in self.ledger.holdings(h).values()), 'somebody holds less than nothing'


def _number(value, otherwise, low, high):
  if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value:
    return otherwise
  return min(high, max(low, float(value)))


def _mean_price(orders, good):
  return float(np.mean([orders[f]['price'] for f, g in FIRMS.items() if g == good]))
