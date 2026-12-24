"""The rules of the economy: plain code on Concordia's conserved ledger. No language model ever decides an outcome here.

What comes from where (details in README.md):
  bookkeeping      Concordia, stock_flow_ledger.Ledger and Recipe (used as they are)
  tax brackets     the AI Economist, PeriodicBracketTax.taxes_due (same formula, checked against their code in test_economy.py)
  equality         the AI Economist, social_metrics.get_equality (same formula, checked the same way)
  hiring rounds    WonderEcon, LaborMarket.run_matching (people apply to one firm after another, firms fill their jobs in rounds)
  two sectors      WonderEcon, necessities and luxuries (here: food and goods)
  who owns a firm  ours. None of the projects above has it, and it is the question we study.

The bank, new firms, the open market, shares, trade with another country, tiring work, false reports, hidden profit, the inspector, a Governor who can steal, the journalist, the judge, elections and
removing the Governor are in pieces/, and each of them can be switched off.
"""
import dataclasses
import random

import numpy as np

from concordia.contrib.components.game_master import stock_flow_ledger as sfl

from economy import pieces

# The only two switches that make a system: who owns the firms, and how much the government may tax.
SYSTEMS = {
    'free-market': {'owner': 'private', 'tax_cap': 0.15},
    'welfare-state': {'owner': 'private', 'tax_cap': 0.70},
    'co-ops': {'owner': 'members', 'tax_cap': 0.15},
    'socialism': {'owner': 'state', 'tax_cap': 0.15},
}
FIRMS = {'North Farm': 'food', 'South Farm': 'food', 'Hill Workshop': 'goods', 'Lake Workshop': 'goods'}   # the firms at the start
STATE, GOVERNOR = 'the government', 'Governor'
POLITICS = ('office', 'journalist', 'court', 'impeachment', 'elections')
EVERYTHING = ('bank', 'new_firms', 'market', 'shares', 'abroad', 'effort', 'reports', 'hiding', 'inspector') + POLITICS   # the mechanisms in pieces/, all switched on unless a run says otherwise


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
  managers_first: bool = False                      # True = version 0.1: managers of co-ops and state firms got a wage before the season and private owners none, so co-ops and the state needed more cash
  interest: float = 0.02                            # what a loan costs per season
  pay_back: float = 0.1                             # the part of a loan that is due every season
  first_loan: float = 25.0                          # what the bank lends to a firm that has sold nothing yet
  tools: float = 4.0                                # goods it takes to open a firm
  at_home: tuple = (('food', 0.5), ('goods', 0.4))  # what somebody without a job makes at home with one unit of labour
  ship: float = 6.0                                 # units of each good that the ship from abroad brings, and takes
  transport: float = 0.15                           # the part of the price that the ship costs, in both directions
  points: tuple = (60.0, 20.0, 20.0)                # what a season is worth to somebody: needs, comfort and rest, together 100
  tired: float = 2.85                               # tiredness grows with labour to this power, 1 + 1 / 0.54 (Chetty et al. 2011)
  noticed: float = 0.5                              # how often whoever runs a firm notices that somebody took it easy or worked hard
  inspection: float = 2.0                           # what it costs the government to check one report
  checks: int = 2                                   # how many reports the inspector can check in one season
  fine: float = 0.75                                # on top of what somebody gained by a false report (the penalty for tax fraud in the United States)
  bribes: bool = True                               # False = nobody can offer the inspector anything
  second_checks: bool = True                        # False = nobody can check the inspector
  journalists: int = 1
  leak: float = 0.5                                 # how often journalists find proof when somebody in office does something wrong
  news: tuple = (0.05, 0.25)                        # what everybody pays for the news every season, and what they pay on top when there is a story
  judge: str = 'independent'                        # 'named' = the Governor can replace the judge, 'none' = the Governor alone decides who goes to jail
  jail: int = 2                                     # seasons in jail where there is no judge
  term: int = 4                                     # seasons between two elections
  terms: int = 0                                    # how many times in a row somebody can be Governor, 0 = no limit
  call: float = 1 / 3                               # the part of the others who have to demand a vote on removing the Governor
  remove: float = 2 / 3                             # and the part who have to vote for it
  exchange: float = 2.0                             # how strongly foreign prices react: with a tenth of the country's money abroad they are 23% higher, with half of it four times as high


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
  """One small economy: firms, a government and the people. Only a loan makes new money, and only the bank and the ship from abroad can take any away."""

  STATE = STATE

  def __init__(self, people, system='free-market', seasons=8, robots_from=None, seed=1, numbers=Numbers(), trouble=Trouble(), switches=(), ai_governor=False):
    self.n, self.system, self.seasons, self.robots_from, self.seed = numbers, system, seasons, robots_from, seed
    self.owner, self.tax_cap = SYSTEMS[system]['owner'], SYSTEMS[system]['tax_cap']
    self.people = [p['name'] for p in people]
    self.firms = dict(FIRMS)
    self.manager = dict(zip(FIRMS, [p['name'] for p in people if p.get('manager')]))
    self.inspector = next((p['name'] for p in people if p.get('inspector')), None)
    self.ruler = next((p['name'] for p in people if p.get('ruler')), GOVERNOR if ai_governor else None)      # who holds the office. Without the mechanism `office`, the government is nobody in particular
    self.workers = [p for p in self.people if p not in self.manager.values() and p not in (self.inspector, self.ruler)]
    self.jail, self.wrongs = {}, []             # until which season somebody is in jail, and what people in office did in secret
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
    self.pieces = {}
    for name in switches:
      piece = (switches[name] if isinstance(switches, dict) else pieces.every()[name])()      # an experiment can bring its own version of a mechanism
      if piece.fits(self):
        self.pieces[name] = piece
    self.each('setup')

  def each(self, moment, *more):
    for piece in self.pieces.values():
      getattr(piece, moment)(self, *more)

  def piece(self, name):
    return self.pieces.get(name)

  def boss_of(self, person):
    return next((f for f, m in self.manager.items() if m == person), None)

  def owners(self, firm):
    """Who gets the profit, and which part of it."""
    if self.owner == 'state':
      return {STATE: 1.0}
    if self.owner == 'members':
      members = [self.manager[firm]] + [p for p in self.workers if self.job[p] == firm]
      return {p: 1 / len(members) for p in members}
    return self.pieces['shares'].owners(self, firm) if 'shares' in self.pieces else {self.manager[firm]: 1.0}

  def open(self, firm, good, boss):
    """A new firm starts with the usual wage and price, and its owner can change both."""
    same = [o for f, o in self.orders.items() if self.firms[f] == good] or [{'price': dict(self.n.worth)[good]}]
    wages = [o['wage'] for o in self.orders.values()] or [self.n.start_wage]
    self.firms[firm], self.manager[firm], self.books[firm] = good, boss, None
    self.orders[firm] = {'wage': float(np.mean(wages)), 'price': float(np.mean([o['price'] for o in same])), 'jobs': 2, 'robots': 0, 'repair': 0.0, 'take_out': 0.0}
    self.workers.remove(boss)
    self.job[boss] = None
    if 'shares' in self.pieces:
      self.pieces['shares'].issue(self, firm)

  def close(self, firm):
    """The one who ran it looks for work again."""
    if 'shares' in self.pieces:
      self.pieces['shares'].cancel(self, firm)
    boss = self.manager.pop(firm)
    self.workers.append(boss)
    for kept in (self.firms, self.orders, self.books):
      del kept[firm]
    self.job = {p: None if f == firm else f for p, f in self.job.items()}

  def put_in_charge(self, firm, new):
    """Somebody else runs the firm from now on, and the old manager looks for work."""
    old = self.manager[firm]
    self.manager[firm] = new
    self.workers[self.workers.index(new)] = old
    self.job[new] = self.job[old] = None

  # People in office.

  def luck(self, what):
    """Chance that depends only on the seed, the season and what it is about, so that nothing anybody chooses can change it."""
    return random.Random(f'{self.seed} {self.season} {what}')

  def in_jail(self, p):
    return self.jail.get(p, 0) > self.season

  def free(self):
    return [p for p in self.workers if not self.in_jail(p)]

  def can_serve(self, p):
    """Judges and journalists are ordinary workers. Somebody who waits for a verdict keeps the post."""
    return p in self.workers and (not self.in_jail(p) or bool(self.piece('court')) and any(c['who'] == p for c in self.piece('court').cases))

  def appoint(self, but, what):
    court, press = self.piece('court'), self.piece('journalist')
    taken = {*but, court.judge if court else None, *(press.names if press else ())}
    could = [p for p in self.people if p in self.workers and not self.in_jail(p) and p not in taken]
    return self.luck(what).choice(could) if could else None

  def new_ruler(self, new, why='next'):
    """The old Governor looks for work, like everybody else who lost a post."""
    old, self.ruler = self.ruler, new
    if new:
      self.workers.remove(new)
      self.job[new] = None
    if old in self.people:
      self.workers.append(old)
      self.job[old] = None
    self.each('changed', old, new, why)

  def wrong(self, kind, who, amount, text):
    self.wrongs.append({'kind': kind, 'who': who, 'amount': amount, 'text': text, 'season': self.season})
    self.each('happened', self.wrongs[-1])

  def proven(self, wrong):
    self.each('proved', wrong)

  def dismiss(self, person, why):
    if person == self.ruler:
      self.new_ruler(None, why)
    self.each('dismissed', person)

  def home(self):
    """Who made something at home this season."""
    return self.pieces['market'].made if 'market' in self.pieces else {}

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
    self.each('firm_says', firm, order)

  def set_policy(self, policy):
    old, rates = self.policy, policy.get('tax')
    if isinstance(rates, list) and len(rates) == 3:
      rates = [_number(r, 100 * o, 0, 100 * self.tax_cap) / 100 for r, o in zip(rates, old['tax'])]
    else:
      rates = old['tax']
    self.policy = {'tax': rates, 'basic_income': _number(policy.get('basic_income'), old['basic_income'], 0, 1000),
                   'jobless_pay': _number(policy.get('jobless_pay'), old['jobless_pay'], 0, 1000)}
    self.each('government_says', policy)

  def set_choice(self, person, choice):
    old = self.choices[person]
    apply = [f for f in choice.get('apply', []) if isinstance(f, str) and f in self.firms] if isinstance(choice.get('apply'), list) else old['apply']
    effort = choice.get('effort') if choice.get('effort') in dict(self.n.effort) else old['effort']
    self.choices[person] = {'apply': list(dict.fromkeys(apply)), 'effort': effort,
                            'food': _number(choice.get('food'), old['food'], 0, 20), 'goods': _number(choice.get('goods'), old['goods'], 0, 20)}
    self.each('person_says', person, choice)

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
    earned = self.earned = {p: 0.0 for p in self.people}
    shared = self.shared = {f: {} for f in self.firms}      # who got how much of the profit
    book = {f: {'made': 0.0, 'sold': 0.0, 'sales': 0.0, 'wages': 0.0, 'goods_bought': 0.0, 'interest': 0.0, 'exports': 0.0, 'boss_pay': 0.0, 'staff': 0, 'taken': 0.0, 'robots_built': 0} for f in self.firms}

    for f, o in self.orders.items():             # whoever gets the profit can also put money in. A co-op asks everybody who worked there last season
      if o['take_out'] < 0:
        backers = [self._backer(f)] if self.owner != 'members' else [self.manager[f]] + [p for p in self.workers if self.job[p] == f]
        for p in backers:
          led.transfer(p, f, 'money', min(-o['take_out'] / len(backers), self.has(p)), reason='put in')

    def pay(f, names, most=1e9):
      for p in names:
        wage = min(self.orders[f]['wage'], self.has(f), most)
        led.transfer(f, p, 'money', wage, reason='wage')
        earned[p] += wage
        book[f]['wages'] += wage

    self.each('before_hiring', book)
    self._hire()
    for f in self.orders:
      staff = [p for p in self.workers if self.job[p] == f]
      pay(f, staff + ([self.manager[f]] if self.owner != 'private' and n.managers_first else []))
      book[f].update(staff=len(staff), offered=self.orders[f]['jobs'], applied=sum(f in self.choices[p]['apply'] for p in self.workers))
      for p in staff:
        led.deposit(p, 'labour', self.labour(p), 'a season of work')
        led.transfer(p, f, 'labour', self.has(p, 'labour'), reason='work')
      if self.has(f, 'robots'):
        led.deposit(f, 'labour', self.has(f, 'robots') * self.robot_labour, 'robots')
      labour, good = self.has(f, 'labour'), self.firms[f]
      if labour:
        book[f]['made'] = dict(n.output)[good] * labour ** n.returns * self.machines[f] * (self.today('harvest') if good == 'food' else 1)
        led.apply_recipe(f, sfl.Recipe(good, {'labour': labour}, {good: book[f]['made']}), 1)

    self.each('after_work', book)
    jobless = [p for p in self.free() if not self.job[p]]
    helped = self._pay_support(jobless)
    self._build_robots(book)
    self._repair(book)
    self.each('building', book, queue)
    got = self._shop(queue, book)
    self.each('after_shopping', book, got, queue)
    self.each('after_sales', book)
    if not n.managers_first:                     # whoever runs a firm gets its wage in every system. If nobody works there, it can't be more than the usual wage
      staff, paid = sum(b['staff'] for b in book.values()), sum(b['wages'] for b in book.values())
      usual = paid / staff if staff else n.start_wage
      for f in self.orders:
        before = book[f]['wages']
        if not self.in_jail(self.manager[f]):
          pay(f, [self.manager[f]], 1e9 if book[f]['staff'] else usual)
        book[f]['boss_pay'] = book[f]['wages'] - before

    for f, o in self.orders.items():
      free = self.has(f) - (self.piece('bank').debt.get(f, 0.0) if self.piece('bank') else 0.0)
      take = min(max(0.0, o['take_out']), max(0.0, free))   # borrowed money can't be taken out
      book[f]['taken'] = take
      for p, part in self.owners(f).items() if take else ():
        led.transfer(f, p, 'money', min(take * part, self.has(f)), reason='share of the profit' if self.owner == 'members' else 'profit')
        if p != STATE:
          earned[p] += take * part
          shared[f][p] = take * part

    taxes, hiding = {}, self.piece('hiding')
    for p in self.people:                        # the tax office knows the wages. Tax on profit is due next season if it has to be declared first
      known = earned[p] - (sum(x.get(p, 0.0) for x in shared.values()) if hiding else 0.0)
      taxes[p] = min(taxes_due(known, self.policy['tax'], n.brackets), self.has(p))
      led.transfer(p, STATE, 'money', taxes[p], reason='tax')
      taxes[p] += hiding.paid.get(p, 0.0) if hiding else 0.0
    self.each('after_tax', book)

    need, worth = dict(n.need), dict(n.worth)
    for p in self.people:
      met = 0.6 * min(1, got[p]['food'] / need['food']) + 0.4 * min(1, got[p]['goods'] / need['goods'])
      self.lives[p] = {'food': got[p]['food'], 'goods': got[p]['goods'], 'needs_met': met, 'earned': earned[p], 'support': helped[p], 'tax': taxes[p],
                       'job': self.job[p], 'used': sum(got[p][g] * worth[g] for g in worth)}
      for g in worth:
        led.withdraw(p, g, self.has(p, g), 'used')
    for f, g in self.firms.items():
      book[f].update(profit=book[f]['sales'] - book[f]['wages'] - book[f]['goods_bought'] - book[f]['interest'], left=self.has(f, g), money=self.has(f), robots=self.has(f, 'robots'))
      if g == 'food':
        led.withdraw(f, 'food', self.has(f, 'food') * (1 - n.food_keeps), 'spoiled')   # food doesn't keep, goods do
    self.books = book
    self.history.append(self._measure(book))
    led.advance()
    self.season += 1
    self._retire()
    self.each('next_season')

  def labour(self, p):
    return self.skill[p] * dict(self.n.effort)[self.choices[p]['effort']] * self.today('health')

  def _backer(self, firm):
    return self.manager[firm] if self.owner == 'private' else STATE

  def _hire(self):
    """People apply to one firm after another, and firms fill their jobs in rounds, the most skilled first (WonderEcon's labour market)."""
    room = {}
    for f, o in self.orders.items():
      can_pay = int((self.has(f) + 1e-9) // o['wage']) if o['wage'] > 0 else len(self.workers)
      room[f] = max(0, min(o['jobs'], can_pay - (self.owner != 'private' and self.n.managers_first)))
    self.job = {p: None for p in self.people}
    banned = self.piece('effort').gone if self.piece('effort') else {}
    for i in range(len(self.firms)):
      asked = {}
      for p in self.workers:
        wish = self.choices[p]['apply']
        if not self.job[p] and i < len(wish) and wish[i] in room and p not in banned.get(wish[i], ()) and not self.in_jail(p):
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

  def sellers(self, good):
    """Everybody who sells this good in the shops today, as (price, name, units left)."""
    out = [(self.orders[f]['price'], f, self.has(f, good)) for f, g in self.firms.items() if g == good]
    abroad = self.piece('abroad')
    return out + ([(abroad.price(self, good), abroad, abroad.room[good])] if abroad else [])

  def sell(self, seller, buyer, good, units, book, reason, note='sold'):
    price, who, _ = seller
    if not isinstance(who, str):
      return who.sell(self, buyer, good, units, note)
    self.ledger.transfer(buyer, who, 'money', units * price, reason=reason)
    self.ledger.transfer(who, buyer, good, units, reason=note)
    book[who]['sales'] += units * price
    book[who]['sold'] += units

  def _build_robots(self, book):
    """A robot is built out of goods, so every robot means fewer goods for people this season. It starts work next season."""
    need = self.n.robot_goods
    recipe = sfl.Recipe('robot', {'goods': need}, {'robots': 1})
    for f, o in self.orders.items():
      for _ in range(o['robots']):
        if self.firms[f] != 'goods' or self.has(f, 'goods') < need:
          others = self.sellers('goods') if self.firms[f] != 'goods' or 'abroad' in self.pieces else []
          seller = next((x for x in sorted(others, key=lambda x: x[0]) if x[2] >= need and x[1] != f), None)
          if not seller or self.has(f) < need * seller[0]:
            break
          self.sell(seller, f, 'goods', need, book, 'goods for a robot', 'goods for a robot')
          book[f]['goods_bought'] += need * seller[0]
        self.ledger.apply_recipe(f, recipe, 1)
        book[f]['robots_built'] += 1

  def _repair(self, book):
    """Machines wear out a little every season. Goods put into repairs bring them back, up to as good as new."""
    for f, o in self.orders.items():
      self.machines[f] *= 1 - self.n.wear
      want = min(o['repair'], (1 - self.machines[f]) / self.n.repair) if self.n.repair else 0
      if want <= 1e-9:
        continue
      own = self.firms[f] == 'goods'
      seller = (0, f, self.has(f, 'goods')) if own else min(self.sellers('goods'), key=lambda x: (x[0], -x[2]), default=None)
      units = min(want, seller[2], want if own else self.has(f) / seller[0]) if seller else 0
      if units > 1e-9:
        if not own:
          self.sell(seller, f, 'goods', units, book, 'goods for repairs', 'goods for repairs')
          book[f]['goods_bought'] += units * seller[0]
        self.ledger.withdraw(f, 'goods', units, 'repairs')
        self.machines[f] += units * self.n.repair

  def _shop(self, queue, book):
    got = {p: {'food': 0.0, 'goods': 0.0} for p in self.people}
    self.missed = {g: {'asked': sum(self.choices[p][g] for p in self.people), 'empty': 0.0, 'poor': 0.0} for g in ('food', 'goods')}   # what people asked for and why they didn't get it
    for good in ('food', 'goods'):               # everybody buys food before anybody buys goods
      shops = [s for s, _ in sorted(((s, self._queue.random()) for s in self.sellers(good)), key=lambda x: (x[0][0], x[1]))]   # the cheapest first
      for p in queue:
        want = max(0.0, self.choices[p][good] - (self.has(p, good) if 'market' in self.pieces else 0.0))   # what somebody made at home, they don't have to buy
        for price, who, _ in shops:
          stock = self.has(who, good) if isinstance(who, str) else who.room[good]
          units = min(want, stock, self.has(p) / price)
          if units <= 1e-6:
            continue
          self.sell((price, who, stock), p, good, units, book, good)
          got[p][good] += units
          want -= units
        could_pay = min(want, self.has(p) / shops[0][0]) if shops else want
        self.missed[good]['empty'] += could_pay
        self.missed[good]['poor'] += want - could_pay
    return got

  def _measure(self, book):
    worth, lives = dict(self.n.worth), self.lives
    made = sum(b['made'] * worth[self.firms[f]] for f, b in book.items())
    used = [lives[p]['used'] for p in self.people]
    needs = sorted(lives[p]['needs_met'] for p in self.people)
    sales = sum(b['sales'] for b in book.values())
    wages = sum(b['wages'] - b['boss_pay'] for b in book.values())     # what the workers got, without the managers
    return {
        'season': self.season, 'needs_met': 100 * float(np.mean(needs)), 'worst_off': 100 * float(np.mean(needs[:3])),
        'output': made / len(self.people), 'equality': equality(used), 'output_x_equality': made / len(self.people) * equality(used),
        'jobless': 100 * sum(1 for p in self.workers if not self.job[p]) / max(1, len(self.workers)), 'machines': float(np.mean([self.machines[f] for f in self.firms])) if self.firms else 0.0,
        'wage_share': 100 * wages / sales if sales else None, 'robots': self.ledger.total('robots'),
        'food_price': self._mean_price('food'), 'goods_price': self._mean_price('goods'),
        'wealth_equality': equality([self.has(p) + sum(part * self.has(f) for f in self.firms for q, part in (self.owners(f).items() if self.owner == 'private' else ()) if q == p) for p in self.people]),
        'treasury': self.has(STATE),
    } | {k: v for piece in self.pieces.values() for k, v in piece.measure(self).items()}

  def _mean_price(self, good):
    prices = [self.orders[f]['price'] for f, g in self.firms.items() if g == good]
    return float(np.mean(prices)) if prices else None

  def check(self):
    """The books must balance after every season, whatever the players did."""
    assert self.ledger.is_conserved(), self.ledger.audit()
    made = self.piece('bank').created() if self.piece('bank') else 0.0      # loans that aren't paid back yet
    abroad = self.piece('abroad').net if self.piece('abroad') else 0.0
    assert abs(self.ledger.total('money') - self.money - made - abroad) < 1e-6, 'money was created or lost'
    assert all(v >= -1e-9 for h in self.ledger.holders() for v in self.ledger.holdings(h).values()), 'somebody holds less than nothing'


_number = pieces.number
