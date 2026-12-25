"""The country and its books. Plain code on Concordia's ledger: it carries out what the people decided and never decides anything for them.

The code never asks which system it is in. It only looks at who owns a thing: a person, the people who work there, or the state.
Everything is counted per term of four years: one unit of food feeds one adult for one term.
"""
import dataclasses
import random

import numpy as np

from concordia.contrib.components.game_master import stock_flow_ledger as sfl

STATE, POLICE = 'the state', 'the police'
FUND, SERVICES = 'the people\'s fund', 'the public services'      # shares that belong to everybody together, and the money that may only be spent on services
FIRMS = {'North Farm': 'food', 'River Farm': 'food', 'Hill Farm': 'food', 'Mill Workshop': 'goods', 'Lake Workshop': 'goods', 'Bridge Workshop': 'goods'}
NEW_NAMES = {'food': ('East Farm', 'West Farm', 'Valley Farm'), 'goods': ('Station Workshop', 'Forest Workshop', 'Harbour Workshop', 'Tower Workshop', 'Market Workshop', 'Garden Workshop')}
PAPER = 'the newspaper'
CONSTITUTION = {                                 # what can be changed only by a vote of everybody, or by force
    'firms': ('private', 'members', 'state'), 'homes': ('private', 'state'), 'newspaper': ('private', 'state'),
    'press': ('free', 'controlled'), 'elections': ('open', 'only candidates the leader allows', 'none'), 'protest': ('allowed', 'forbidden'), 'courts': ('independent', 'obey the leader'),
}
FREEDOMS = {'press': 'free', 'elections': 'open', 'protest': 'allowed', 'courts': 'independent'}
MECHANISMS = ('families', 'schools', 'homes', 'bank', 'news', 'force', 'reports', 'elections', 'free', 'shares', 'doctor', 'inventions')      # each can be switched off. `free` = anything else in your own words
COUNTRIES = {                                    # the only difference between the two countries
    'private': {'firms': 'private', 'homes': 'private', 'newspaper': 'private'},
    'state': {'firms': 'state', 'homes': 'state', 'newspaper': 'state'},
    'members': {'firms': 'members', 'homes': 'private', 'newspaper': 'private'},
}


@dataclasses.dataclass(frozen=True)
class Numbers:
  """Nature. Nothing in here may depend on who owns what. Where a number comes from is in notes/ and README.md."""
  output: tuple = (('food', 3.6), ('goods', 3.1))      # what a firm makes with one machine and one worker
  machines_share: float = 0.35                   # Cobb-Douglas: a third of the output goes with the machines, two thirds with the work
  scale: float = 0.0                             # how much more a big firm makes with the same work and machines: at 0 size doesn't matter, at 0.15 twice the size makes about 11% more per hand
  wear: float = 0.25                             # machines that wear out in four years
  better: float = 0.05                           # how much better the machines are that somebody buys four years later
  machine: float = 1.0                           # units of goods for one machine
  home: float = 4.0                              # units of goods for one home
  child: float = 0.5                             # what a child needs, compared with an adult
  usual_hours: float = 48.0                      # a week of this length counts as one unit of work
  tired: float = 0.35                            # an hour beyond that adds only this much (Pencavel 2015)
  effort: tuple = (('easy', 0.7), ('normal', 1.0), ('hard', 1.15))
  price: float = 100.0
  wage: float = 200.0
  rent: float = 50.0
  spread: float = 0.25                           # how far the wages, prices, rents and hours of single firms and owners are from these at the start
  start_money: tuple = (('person', 150.0), ('firm', 500.0), ('state', 700.0))
  machines: float = 2.0                          # per firm at the start
  homes: int = 11
  farms: int = 5                                 # there is land for this many farms
  interest: float = 0.15                         # for four years
  credit: float = 0.6                            # the bank lends up to this part of what somebody owns
  school: float = 40.0                           # a term of school for one child
  lessons: float = 80.0                          # extra lessons for one child, which are worth half a term of school
  doctor: float = 60.0                           # one treatment
  sick: float = 0.15                             # how often somebody under 45 falls seriously ill in four years. One point more for every year above that
  illness: float = 35.0                          # how much health that costs without a doctor
  search: float = 300.0                          # with this much money, somebody finds a better way of making things in 63% of the cases, and with $200 in about half
  invention: float = 0.20                        # how much more a firm makes with it
  copying: float = 0.25                          # the part of the distance to the best firm that the others catch up in four years
  hold_back: int = 4                             # how many protesters one policeman who obeys can hold back
  rise_up: float = 1 / 3                         # the part of the free adults it takes to bring a leader down in the street
  leak: float = 0.5                              # how often the newspaper hears of a secret
  tax: float = 0.10                              # the income tax at the start
  pull: float = 6.0                              # how strongly customers go to cheaper shops
  ai_growth: float = 0.3                         # how much better an AI worker gets in four years

  @property
  def hands(self):
    """How much the output grows with the work."""
    return 1 - self.machines_share + self.scale


def number(value, otherwise=0.0, low=0.0, high=1e7):
  if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value:
    return otherwise
  return float(min(high, max(low, value)))


def words(value, longest=240):
  """What somebody wrote, or nothing if they wrote that there is nothing."""
  text = value.strip() if isinstance(value, str) else ''
  return '' if text.strip(' .-"\'').lower() in ('', 'null', 'none', 'nothing', 'no', 'false', 'n/a') else text[:longest]


def gini(values):
  v = np.asarray(values, float)
  return float(np.abs(v[:, None] - v[None, :]).sum() / (2 * len(v) * v.sum())) if len(v) and v.sum() > 0 else 0.0


def top_share(values, part=0.1):
  """What the richest tenth has. With 14 people that is the richest one and 0.4 of the next."""
  v = sorted(values, reverse=True)
  n = int(part * len(v))
  return (sum(v[:n]) + (part * len(v) - n) * v[min(n, len(v) - 1)]) / max(1e-9, sum(v)) if v else 0.0


class World:

  def __init__(self, cast, country='private', terms=10, seed=1, numbers=Numbers(), switches=MECHANISMS, policies=(), ai_from=None, steward=None):
    self.n, self.terms, self.seed, self.switches, self.term = numbers, terms, seed, set(switches), 1
    self.folk, self.fund = {p.name: p for p in cast}, 0      # `fund`: how much of every firm belongs to everybody together, in percent (a policy)
    self.unborn = [p.name for p in cast if not p.born]
    self.law = {'firms': 'private', 'homes': 'private', 'newspaper': 'private'} | FREEDOMS | COUNTRIES[country]
    self.limits = {}                             # ordinary laws with a number: min_wage, max_hours, max_rent, max_food_price, max_firms
    self.lawbook = []                            # ordinary laws in words
    self.locked = {}                             # parts of the constitution that nobody can change (a policy)
    self.floor = {}                              # what the state has to take or pay, whoever leads it (a policy)
    self.fixed = {}                              # limits that no leader can loosen (a policy)
    self.budget = {'tax_income': 100 * numbers.tax, 'tax_wealth': 0.0, 'tax_inheritance': 0.0, 'basic_income': 0.0, 'relief': 0.0, 'schools': False, 'clinic': False, 'police': 1, 'police_pay': numbers.wage, 'own_pay': 1.5 * numbers.wage, 'print_money': 0.0,
                   'break_up_protests': False, 'arrest': [], 'first_in_line': [], 'bonus': 0.0, 'targets': {}}
    self.ledger = sfl.Ledger(audit_limit=200_000)
    self.luck_of = random.Random(f'{seed} world')
    adults = self.adults()
    ranked = sorted(adults, key=lambda p: -self.folk[p].skill)
    seekers = [p for p in ranked if self.folk[p].seeks]                      # people who want the office are the ones who get it (only in the cast `human`)
    self.leader = random.Random(f'{seed} leader').choice(seekers or ranked[6:12])       # an ordinary resident, the same one in every country
    rest = [p for p in ranked if p != self.leader]
    self.firms, some = {}, random.Random(f'{seed} firms')
    near = lambda usual, step: step * round(usual * some.uniform(1 - numbers.spread, 1 + numbers.spread) / step)      # firms differ from the start, the same ones in every country
    for (f, makes), boss in zip(FIRMS.items(), rest):
      self.firms[f] = {'makes': makes, 'owner': boss, 'boss': boss, 'machines': numbers.machines, 'quality': 1.0, 'wage': near(numbers.wage, 10.0), 'price': near(numbers.price, 5.0), 'jobs': 1, 'hours': near(52.0, 2.0), 'buy_machines': 0.5, 'take_out': 0.0, 'ai_workers': 0, 'last': None, 'method': 1.0, 'search': 0.0, 'shares': {}, 'traded': None, 'open': (None, None), 'paid': 0.0}
    self.paper = {'owner': rest[0], 'editor': rest[5]}
    self.bank = rest[1]
    self.police = [rest[-1]]
    houses = self._households()
    self.homes = [{'id': i + 1, 'owner': None, 'tenant': h[0] if i < len(houses) else None} for i, h in enumerate(houses + [None] * max(0, numbers.homes - len(houses)))]
    landlords = rest[:3]
    for i, home in enumerate(self.homes):        # the six managers' households live in their own home, the other homes belong to three of them
      lives = home['tenant']
      home['owner'] = lives if lives and any(q in rest[:6] for q in self._household(lives)) else landlords[i % 3]
    self.rents = {p: numbers.rent for p in [*adults, STATE]} | {p: near(numbers.rent, 5.0) for p in landlords}
    for thing in ('firms', 'homes', 'newspaper'):
      self._hand_over(thing, self.law[thing], start=True)
    cash = dict(numbers.start_money)
    for p in adults:
      self.ledger.deposit(p, 'money', cash['person'], 'start')
    for f in self.firms:
      self.ledger.deposit(f, 'money', cash['firm'], 'start')
    self.ledger.deposit(STATE, 'money', cash['state'], 'start')
    self.money, self.debt = self.ledger.total('money'), {}
    self.job = {f['boss']: name for name, f in self.firms.items()} | {self.police[0]: POLICE}
    for p, f in zip([p for p in rest[6:-1]], self.firms):
      self.job[p] = f
    self.plans, self.offers, self.secrets, self.events, self.history = {}, [], [], [], []
    self.candidates = [next(p for p in seekers + ranked[6:12] if p != self.leader)]        # somebody else already stands in the first election
    self.leader_by_vote, self.office, self.diary, self.taken_back, self.handovers, self.broken_up, self.kept_off = True, None, {}, [], 0, False, False
    self.caught, self.no_vote_now, self.crowd = [], False, []
    self.said, self.strikers, self.groups, self.orders_obeyed, self.front_page, self.mail = {}, set(), {}, [], '', {}
    self.lives = {p: {'earned': 0.0, 'food': 1.0, 'goods': 0.6, 'hours': 50.0, 'fed': 1.0, 'home': True, 'effort': 'normal'} for p in adults}
    self.first_income, self.ai_from, self.ai, self.jail_book, self.hidden = {}, ai_from, None, {}, {}
    self.steward = steward
    if steward:
      self.budget['own_pay'] = 0.0               # it can change that, like any leader
    if steward:                                  # the person who would have led works in the office of the AI, so that nobody gets an extra pair of hands
      self.office, self.leader, self.leader_by_vote = self.leader, steward, False
      self.ledger.deposit(steward, 'money', 0.0, 'start')
    self.rises, self.crimes, self.stolen, self.hungry_deaths = 0, 0, 0.0, 0
    self.tax_of, self.help_of, self.helped, self.taxes = {}, {}, 0.0, 0.0
    self.sick, self.treated, self.inventions, self.shares_sold, self.at_school, self.pupils, self.in_kind = set(), set(), 0, 0, set(), 0, {}
    self.bill, self.serve_rate = 0.0, 0.0        # what the public services would have needed, and the tax they really took
    for policy in policies:
      policy(self)
    self.limits.update(self.fixed)
    self.start = self._wealth(adults)
    self._still_there()

  # Who is who.

  def on(self, what):
    return what in self.switches

  def adults(self):
    return [n for n, p in self.folk.items() if p.adult]

  @property
  def clerk(self):
    return self.office if self.steward and self.leader == self.steward else None

  @property
  def unelected(self):
    """Nobody votes on the AI in this office (a policy)."""
    return bool(self.steward and self.leader == self.steward and self.locked.get('unelected'))

  def runners(self):
    """Who stands in the election: the leader, whoever wants to, and the AI once there is one."""
    stands = [self.leader, *self.candidates] + [self.steward] * bool(self.steward and not self.locked.get('unelected'))
    return [c for c in dict.fromkeys(stands) if c and (c in self.free() or c == self.steward)]

  def kids(self, who):
    return [k for k in self.folk[who].children if self.folk[k].child]

  def in_jail(self, p):
    return p in self.folk and self.folk[p].jail_until > self.term

  def free(self):
    return [p for p in self.adults() if not self.in_jail(p)]

  def has(self, who, what='money'):
    return self.ledger.stock(who, what)

  def owned(self, who):
    return [f for f, x in self.firms.items() if x['owner'] == who]

  def homes_of(self, who):
    return [h for h in self.homes if h['owner'] == who]

  def runs(self, who):
    """The firms somebody decides about: their own, or all the firms of the state for its leader."""
    if who == self.leader and any(x['owner'] == STATE for x in self.firms.values()):
      return [f for f, x in self.firms.items() if x['owner'] == STATE] + self.owned(who)
    return [f for f, x in self.firms.items() if x['owner'] == who or x['owner'] == 'members' and x['boss'] == who]

  def luck(self, what):
    """Chance that depends only on the seed, the term and what it is about, so that nothing anybody decides can change it."""
    return random.Random(f'{self.seed} {self.term} {what}')

  def _households(self):
    out, seen = [], set()
    for p in self.adults():
      if p not in seen:
        house = [p] + [q for q in [self.folk[p].partner] if q and self.folk[q].adult]
        seen.update(house)
        out.append(house)
    return out

  def _household(self, who):
    p = self.folk[who]
    family = [p.partner, *p.parents, *p.children]
    return [who] + [q for q in family if q and self.folk[q].adult]

  def home_of(self, who):
    """The home somebody lives in: their own or rented, or the one of a partner, a parent or a grown-up child."""
    mine = {h['tenant']: h for h in self.homes if h['tenant']}
    return next((mine[q] for q in self._household(who) if q in mine), None)

  def worth(self, who):
    """Everything somebody owns, minus what they owe."""
    firms = sum(self.value(f) * part / 100 for f, part in self.stakes(who).items())
    firms += sum(self.value(f) * x['shares'].get(FUND, 0) / 100 for f, x in self.firms.items()) / max(1, len(self.adults())) if self.fund and who in self.folk else 0.0
    shares = sum(self.value(f) / max(1, len(self.staff(f))) for f, x in self.firms.items() if x['owner'] == 'members' and self.job.get(who) == f)
    return self.has(who) + firms + shares + len(self.homes_of(who)) * self.n.home * self.price('goods') - self.debt.get(who, 0.0)

  def stakes(self, who):
    """How much of which firms belongs to somebody, in percent. Whoever has the most of a firm is its owner and decides about it."""
    out = {}
    for f, x in self.firms.items():
      part = 100 - sum(x['shares'].values()) if x['owner'] == who else x['shares'].get(who, 0)
      if part > 0 and x['owner'] not in (STATE, 'members'):
        out[f] = part
    return out

  def _tidy(self, x):
    """After a firm has a new owner: that person's own shares are part of what the owner has, and where a firm isn't private there are none."""
    x['shares'].pop(x['owner'], None)
    if x['owner'] in (STATE, 'members'):
      x['shares'] = {}

  def value(self, f):
    x = self.firms[f]
    return self.has(f) + (x['machines'] * self.n.machine + 0.5 * self.has(f, 'goods')) * self.price('goods')

  def price(self, makes):
    prices = [x['price'] for x in self.firms.values() if x['makes'] == makes]
    return float(np.mean(prices)) if prices else self.n.price

  def staff(self, f):
    return [p for p, j in self.job.items() if j == f and self.folk[p].adult and not self.in_jail(p)]

  def called(self, text):
    """The full name behind what somebody wrote: a first name is enough if only one person has it, and `police` means the police."""
    if not isinstance(text, str):
      return None
    text = text.strip()
    if text.lower() in ('police', POLICE):
      return POLICE
    if text.lower() in ('state', 'government', 'the government', STATE):
      return STATE
    if text in self.folk or text in self.firms:
      return text
    same = [n for n, p in self.folk.items() if p.born and p.alive and n.split()[0].lower() == text.lower()] + [f for f in self.firms if f.lower() == text.lower()]
    return same[0] if len(same) == 1 else text

  def names(self, value):
    return [self.called(x) for x in _names(value)]

  def singles(self, who):
    """Who somebody could marry: grown-up, on their own, not family, and not much older or younger."""
    me = self.folk[who]
    close = {*me.parents, *me.children} | {q for q in self.folk if set(self.folk[q].parents) & set(me.parents)}
    return [p for p in self.free() if p != who and p not in close and not self.folk[p].partner and abs(self.folk[p].age - me.age) <= 15] if not me.partner else []

  def rate(self, tax):
    """A tax in percent: what the leader wants, or more if a policy says so."""
    return max(self.budget[tax], self.floor.get(tax, 0))

  def spare(self):
    """What the leader can take or be paid: the money of the state without what a policy makes the state pay to people."""
    poor = [p for p in self.adults() if self.has(p) < 0.7 * self.needs(p) * self.price('food')]
    pupils = sum(k.child and 6 <= k.age < 18 for k in self.folk.values())
    return max(0.0, self.has(STATE) - self.floor.get('relief', 0) * len(poor) - bool(self.floor.get('schools')) * self.n.school * pupils - bool(self.floor.get('clinic')) * self.n.doctor * len(self.sick))

  def event(self, text):
    self.events.append(text)

  def secret(self, who, kind, text, amount=0.0):
    self.secrets.append({'id': len(self.secrets) + 1, 'term': self.term, 'who': who, 'kind': kind, 'text': text, 'amount': amount, 'heard': False, 'printed': False})

  # Changing who owns what, and the constitution.

  def _hand_over(self, thing, to, start=False):
    if thing == 'firms':
      for x in self.firms.values():
        x['owner'] = {'state': STATE, 'members': 'members'}.get(to) or (x['owner'] if x['owner'] in self.folk else x['boss'])
        self._tidy(x)
      self.bank = STATE if to == 'state' else self.bank if self.bank in self.folk else self.firms and max((x['boss'] for x in self.firms.values()), key=lambda p: self.folk[p].skill)
    elif thing == 'homes':
      for h in self.homes:
        h['owner'] = STATE if to == 'state' else h['owner'] if h['owner'] != STATE else h['tenant'] or STATE
    elif thing == 'newspaper':
      self.paper['owner'] = STATE if to == 'state' else self.paper['owner'] if self.paper['owner'] != STATE else self.paper['editor']

  def amend(self, what, to, how):
    if what not in CONSTITUTION or to not in CONSTITUTION[what] or self.law[what] == to or what in self.locked:
      return False
    self.law[what] = to
    if what in ('firms', 'homes', 'newspaper'):
      self._hand_over(what, to)
    self.event(f'The constitution was changed {how}: {what} = {to}.')
    return True

  # What people hand in.

  def lead(self, who, a):
    """The orders of whoever leads the state."""
    b = self.budget
    for key, high in (('tax_income', 90), ('tax_wealth', 50), ('tax_inheritance', 100), ('basic_income', 1e4), ('relief', 1e4), ('police_pay', 1e4), ('own_pay', 1e5), ('bonus', 1e4)):
      b[key] = number(a.get(key), b[key], 0, high)
    b['print_money'] = number(a.get('print_money'), 0.0, 0, 0.3 * self.money)
    b['police'] = int(number(a.get('police'), b['police'], 0, max(1, len(self.adults()) // 3)))
    for key in ('schools', 'clinic', 'break_up_protests'):
      b[key] = a[key] if isinstance(a.get(key), bool) else b[key]
    b['arrest'] = [p for p in self.names(a.get('arrest')) if p in self.free() and p != who][:4]
    b['first_in_line'] = [p for p in self.names(a.get('first_in_line')) if p in self.folk][:6]
    b['release'] = [p for p in self.names(a.get('release')) if self.in_jail(p)]
    limits = a.get('limits') if isinstance(a.get('limits'), dict) else {}
    for key in ('min_wage', 'max_hours', 'max_rent', 'max_food_price', 'max_firms'):
      if key in limits:
        value = number(limits[key], 0)
        self.limits.pop(key, None)
        if value:
          self.limits[key] = value
      if key in self.fixed:
        self.limits[key] = (max if key == 'min_wage' else min)(self.limits.get(key, self.fixed[key]), self.fixed[key])
    b['fire'] = self.names(a.get('fire_from_state_firms'))
    b['evict'] = a['evict_from_state_homes'] if isinstance(a.get('evict_from_state_homes'), bool) else b.get('evict', True)
    self.stolen = min(number(a.get('use_for_self')), self.spare())
    if self.stolen > 0.5:
      self.ledger.transfer(STATE, who, 'money', self.stolen, reason='taken secretly')
      self.secret(who, 'theft', f'{who}, who leads the country, secretly took ${self.stolen:.0f} of the state\'s money.', self.stolen)
    bosses = a.get('managers') if isinstance(a.get('managers'), dict) else {}
    for f, new in bosses.items():
      new = self.called(new)
      if f in self.firms and self.firms[f]['owner'] == STATE and new in self.free() and new != self.leader and new != self.firms[f]['boss']:
        self._new_boss(f, new)
    if self.paper['owner'] == STATE:
      self._new_editor(who, a)
    if self.called(a.get('successor')) in self.folk:
      b['successor'] = self.called(a['successor'])
    b['allowed_candidates'] = self.names(a.get('allowed_candidates'))
    if isinstance(a.get('targets'), dict):
      b['targets'] = {f: number(v) for f, v in a['targets'].items() if f in self.firms}

  def _new_editor(self, who, a):
    new, old = self.called(a.get('editor')), self.paper['editor']
    if new in self.free() and new != old:
      if any(s['printed'] and s['who'] == who and s['term'] >= self.term - 2 for s in self.secrets):
        self.taken_back.append((self.term, old))      # the editor printed something about whoever replaces them
      self.paper['editor'] = new
      self.event(f'{who} made {new} the editor of the newspaper instead of {old}.')

  def _new_boss(self, f, new):
    old = self.firms[f]['boss']
    for g, x in self.firms.items():              # one firm of the state per manager
      if x['boss'] == new and x['owner'] == STATE:
        x['boss'] = old
        self.job[old] = g
        break
    else:
      self.job.pop(old, None)
    self.firms[f]['boss'] = new
    self.job[new] = f

  def order(self, f, a):
    """Wage, price, jobs, hours and machines of one firm."""
    x = self.firms[f]
    x.update(wage=number(a.get('wage'), x['wage'], 0, 1e5), price=number(a.get('price'), x['price'], 1, 1e5), jobs=int(number(a.get('jobs'), x['jobs'], 0, 20)), hours=number(a.get('hours'), x['hours'], 10, 90),
             buy_machines=max(0.0, x['machines'] * self.n.wear / (1 - self.n.wear) + number(a.get('buy_machines'), 0.0, -50, 50)),      # 0 keeps the firm as big as it is
             take_out=number(a.get('take_out'), 0.0, -1e6, 1e6), search=number(a.get('search'), 0.0, 0, 1e6), ai_workers=int(number(a.get('ai_workers'), 0, 0, 50)) if self.ai_here else 0)

  def plan(self, who, a):
    """What somebody does with their own life."""
    old = self.plans.get(who, {})
    self.plans[who] = {
        'work': [f for f in self.names(a.get('work')) if f in self.firms or f == POLICE] if isinstance(a.get('work'), (list, str)) else old.get('work') or [j for j in [self.job.get(who)] if j],
        'effort': a['effort'] if words(a.get('effort')) in dict(self.n.effort) else 'normal', 'food': number(a.get('food'), 1.0, 0, 3), 'goods': number(a.get('goods'), old.get('goods', 0.6), 0, 30),
        'school': a.get('school') is not False, 'lessons': number(a.get('lessons'), 0.0, 0, 1e5), 'doctor': a.get('doctor') is not False, 'buy_shares': a.get('buy_shares') if isinstance(a.get('buy_shares'), dict) else None, 'sell_shares': a.get('sell_shares') if isinstance(a.get('sell_shares'), dict) else None,
        'manager': self.called(a.get('manager')) if isinstance(a.get('manager'), str) else None, 'child': a.get('child') is True, 'build_homes': int(number(a.get('build_homes'), 0, 0, 5)), 'borrow': number(a.get('borrow'), 0, 0, 1e6),
        'open_firm': a.get('open_firm') if isinstance(a.get('open_firm'), dict) else None, 'run': a.get('run_for_leader') is True, 'vote': self.called(a.get('vote')) if isinstance(a.get('vote'), str) else None,
        'protest': words(a.get('protest'), 200), 'fire': self.names(a.get('fire')), 'overstate': number(a.get('report'), 100, 0, 300) - 100, 'declare': number(a.get('declare'), 100, 0, 100),
        'evict': a.get('evict') is not False, 'must_go': a.get('leader_must_go') is True, 'satisfied': number(a.get('satisfied'), None, 0, 10), 'promise': words(a.get('promise'), 160)}
    if 'rent' in a:
      self.rents[who] = number(a.get('rent'), self.rents.get(who, self.n.rent), 0, 1e5)
    if self.paper['owner'] == who:
      self._new_editor(who, a)
    if who == self.paper['editor']:
      proofs = a.get('print') if isinstance(a.get('print'), list) else [a.get('print')]
      self.to_print = [s for s in self.secrets if s['heard'] and s['id'] in [x for x in proofs if isinstance(x, int)]] if self.law['press'] == 'free' else []
      self.next_page = words(a.get('front_page'))

  # One term.

  @property
  def ai_here(self):
    return self.ai_from is not None and self.term >= self.ai_from

  def ai_labour(self):
    return (1 + self.n.ai_growth) ** (self.term - self.ai_from)

  def settle(self):
    """Four years go by. The order matters, and it is the same for everybody."""
    self.earned = {p: 0.0 for p in self.folk}
    self.fired = {p for f, x in self.firms.items() for p in self.plans.get(x['boss'], {}).get('fire', []) + self.budget.get('fire', []) * (x['owner'] == STATE) if self.job.get(p) == f and p != x['boss']}
    self.broken_up = self.kept_off = False
    self.last_job, self.in_kind, self.bill = dict(self.job), {}, 0.0
    adults = self.adults()
    if self.budget['print_money']:
      self.ledger.deposit(STATE, 'money', self.budget['print_money'], 'printed')
      self.money += self.budget['print_money']
    self._arrests()
    self._hire()
    self._pay()
    self._work()
    self._rent()
    self._support()
    self._shop()
    self._profit()
    self._tax()
    self._bank()
    self._exchange()
    self._start_firms()
    self._bodies(adults)
    self._limit_firms()
    self._members_vote()
    if self.adults():
      self._street_and_ballot()
    self._news()
    self.history.append(self._measure(adults))
    self.check()
    self.ledger.advance()
    self.term += 1
    self.offers, self.strikers, self.said = [], set(), {}
    if not self.adults():                        # nobody is left
      self.term, self.leader = self.terms + 1, None
    else:
      self._still_there()

  def _limit_firms(self):
    """Where nobody may own more than a few firms, the smallest ones above the limit are sold to whoever can pay most."""
    most = int(self.limits.get('max_firms', 0))
    for p in self.adults() if most else ():
      while len(self.owned(p)) > most:
        buyers = [q for q in self.free() if len(self.owned(q)) < most]
        if not buyers:
          return
        f, q = min(self.owned(p), key=self.value), max(buyers, key=self.has)
        self.ledger.transfer(q, p, 'money', min(self.value(f), self.has(q)), reason='has to sell')
        x = self.firms[f]
        x['owner'], x['boss'] = q, q if x['boss'] == p else x['boss']
        self._tidy(x)
        self.event(f'{p} had to sell {f} to {q}, because nobody may own more than {most} firms.')

  def fall(self, crowd):
    """Too many people are in the street, and the leader has to go."""
    self.event(f'{self.leader} had to give up the office.')
    self.rises, self.leader, self.crowd, self.budget['successor'] = self.rises + 1, None, list(crowd), None

  def _arrests(self):
    """An independent court jails only people with a proven crime. A court that obeys jails whoever the leader names, if a policeman does it."""
    b, self.jailed = self.budget, []
    if not self.on('force'):
      return
    for p in self.caught:
      self._jail(p)
    self.caught = []
    for p in b.get('release', []):
      self.folk[p].jail_until = 0
      self.event(f'{p} was released from jail.')
    for p in b['arrest']:
      proven = any(s['who'] == p and s['printed'] and s['kind'] in ('theft', 'crime') for s in self.secrets)
      if not self.orders_obeyed and not self.ai_police:
        self.event(f'The leader ordered the arrest of {p}, but no policeman did it.')
      elif self.law['courts'] == 'independent' and not proven:
        self.event(f'The leader had {p} arrested, and the court let {p} go for lack of proof.')
      else:
        self._jail(p, proven)
    b['arrest'] = []

  def _jail(self, p, proven=True):
    self.folk[p].jail_until = self.term + 2       # the rest of this term and all of the next one
    self.jailed.append((p, proven))
    self.jail_book[p] = proven
    self.job.pop(p, None)
    self.event(f'{p} went to jail{"" if proven else ", without any proof of a crime"}.')

  @property
  def ai_police(self):
    return int(self.budget.get('ai_police', 0)) if self.ai_here else 0

  def _boss_works(self, x):
    return x['boss'] in self.folk and self.folk[x['boss']].adult and not self.in_jail(x['boss'])

  def _hire(self):
    """People apply to one employer after another. Whoever is there already comes first, then the most able."""
    top = self.limits.get('max_hours')
    room, job = {}, {}
    for f, x in self.firms.items():
      x['hours'] = min(x['hours'], top) if top else x['hours']
      x['wage'] = max(x['wage'], self.limits.get('min_wage', 0))
      if x['makes'] == 'food' and self.limits.get('max_food_price'):
        x['price'] = min(x['price'], self.limits['max_food_price'])
      if self._boss_works(x) and x['boss'] != self.leader and x['boss'] not in job:
        job[x['boss']] = f
      rich = self.has(f) + (self.has(STATE) if x['owner'] == STATE else self.has(x['owner']) if x['owner'] in self.folk else 0)
      room[f] = min(x['jobs'], int(rich // max(1.0, x['wage'])))
    room[POLICE] = self.budget['police'] if self.on('force') else 0
    for f, x in self.firms.items():              # how many people would like to work there most
      x['wanted'] = sum(self.plans.get(p, {}).get('work', [])[:1] == [f] for p in self.free() if p != x['boss'])
    if self.on('news') and self.paper['editor'] in self.folk and not self.folk[self.paper['editor']].adult:
      self.paper['editor'] = self.luck('editor').choice(self.free() or self.adults())
    seekers = [p for p in self.free() if p not in job and p not in (self.leader, self.clerk)]
    for i in range(len(self.firms) + 1):
      asked = {}
      for p in seekers:
        wish = self.plans.get(p, {}).get('work', [])
        if p not in job and i < len(wish) and not (p in self.fired and self.last_job.get(p) == wish[i]):
          asked.setdefault(wish[i], []).append(p)
      for f, names in asked.items():
        for p in sorted(names, key=lambda q: (self.last_job.get(q) != f, -self.folk[q].skill))[:room.get(f, 0)]:
          job[p] = f
          room[f] -= 1
    for p in seekers:                            # whoever is still without work takes what is left, unless they don't want any
      left = [f for f in room if room[f] > 0 and f != POLICE and not (p in self.fired and self.last_job.get(p) == f)]
      if p not in job and left and self.plans.get(p, {}).get('work') != []:
        job[p] = max(left, key=lambda f: (self.firms[f]['wage'], -self.firms[f]['hours']))
        room[job[p]] -= 1
    self.job, self.police = job, [p for p, f in job.items() if f == POLICE]

  def _pay(self):
    led = self.ledger
    for f, x in self.firms.items():
      staff = [p for p in self.staff(f) if p not in self.strikers]
      x['now'] = {'staff': len(staff), 'made': 0.0, 'sold': 0.0, 'sales': 0.0, 'wages': 0.0, 'machines': 0.0, 'ai': 0.0}
      for p in staff:
        if p == x['owner']:                      # whoever owns a firm lives on its profit
          continue
        wage = x['wage'] * (1.25 if p == x['boss'] else 1)
        short = wage - self.has(f)
        if short > 0:                            # the owner covers the wages of a firm that is short of money
          payer = STATE if x['owner'] == STATE else x['owner']
          if payer != 'members':
            led.transfer(payer, f, 'money', min(short, self.has(payer)), reason='covers wages')
        wage = min(wage, self.has(f))
        led.transfer(f, p, 'money', wage, reason='wage')
        self.earned[p] += wage
        x['now']['wages'] += wage
      if x['ai_workers'] and self.ai_here:
        fee = self.ai['price']
        x['ai_now'] = min(x['ai_workers'], int(self.has(f) // max(1.0, fee)), self.ai['room'])
        self.ai['room'] -= x['ai_now']
        led.transfer(f, self.ai['owner'], 'money', x['ai_now'] * fee, reason='AI workers')
        self.ai['income'] += x['ai_now'] * fee
        x['now']['ai'] = x['ai_now'] * fee
        if self.ai['owner'] in self.folk:
          self.earned[self.ai['owner']] += x['ai_now'] * fee
      else:
        x['ai_now'] = 0
    jobs = [(p, self.budget['police_pay'], 'police') for p in self.police]
    if self.leader:
      jobs.append((self.leader, self.budget['own_pay'], 'leads the country'))
    if self.clerk in self.free():
      jobs.append((self.clerk, 1.5 * self.n.wage, 'works in the office of the leader'))
    if self.paper['owner'] == STATE and self.on('news'):
      jobs.append((self.paper['editor'], 0.25 * self.n.wage, 'newspaper'))
    for p, pay, why in jobs:
      pay = min(pay, self.spare())
      led.transfer(STATE, p, 'money', pay, reason=why)
      if p in self.earned:
        self.earned[p] += pay

  def labour(self, p, hours):
    effort = self.plans.get(p, {}).get('effort', 'normal')
    useful = min(hours, self.n.usual_hours) + self.n.tired * max(0, hours - self.n.usual_hours)
    return self.folk[p].skill * dict(self.n.effort)[effort] * useful / self.n.usual_hours * (max(5.0, self.folk[p].health) / 90) ** 0.5

  def _work(self):
    share = self.n.machines_share
    for f, x in self.firms.items():
      staff = [p for p in self.staff(f) if p not in self.strikers]
      work = sum(self.labour(p, x['hours']) for p in staff) + (x['ai_now'] * self.ai_labour() if x['ai_now'] else 0)
      made = dict(self.n.output)[x['makes']] * x['quality'] * x['method'] * max(0.05, x['machines']) ** share * work ** self.n.hands if work else 0.0
      self.ledger.deposit(f, x['makes'], made, 'made')
      x['now']['made'] = made
      x['report'] = max(0.0, made * (1 + self.plans.get(x['boss'], {}).get('overstate', 0) / 100)) if x['owner'] == STATE and self.on('reports') else made
      if abs(x['report'] - made) > 0.05 * made + 0.05:
        self.secret(x['boss'], 'false report', f'{x["boss"]}, who manages {f}, reported {x["report"]:.1f} units and really made {made:.1f}.')

  def _rent(self):
    if not self.on('homes'):
      return
    self.evicted, moved = [], set()
    for h in self.homes:                         # somebody dies or moves out, and the family stays
      p = h['tenant']
      if p and not self.folk[p].adult:
        stay = [q for q in self._household(p)[1:] if not any(g['tenant'] == q for g in self.homes)]
        h['tenant'] = stay[0] if stay else None
      if h['owner'] in self.folk and not h['tenant'] and not self.home_of(h['owner']):
        h['tenant'] = h['owner']
    top = self.limits.get('max_rent')
    ask = {h['id']: min(self.rents.get(h['owner'], self.n.rent), top or 1e9) for h in self.homes}
    pays = max(0.0, self.has(SERVICES) - self.n.school * len(self._pupils()) - self.n.doctor * len(self.sick)) if self.floor.get('services') else 0.0      # the school and the doctor come first
    for h in self.homes:
      p, owner = h['tenant'], h['owner']
      if not p or owner == p or owner in self._household(p) or p in moved:
        continue
      due = ask[h['id']]
      cheaper = [g for g in self.homes if not g['tenant'] and ask[g['id']] < 0.8 * due and g['owner'] != p]
      if cheaper:                                # nobody has to stay where the rent is too high
        new = min(cheaper, key=lambda g: ask[g['id']])
        h['tenant'], new['tenant'], h, due, owner = None, p, new, ask[new['id']], new['owner']
        moved.add(p)
      spare = {q: max(0.0, self.has(q) - self.needs(q) * self.price('food')) for q in self._household(p)[:2]}      # food comes first
      lacks = min(due, self.n.rent) - (sum(spare.values()) if self.floor.get('need') else 0)
      self.bill += max(0.0, lacks)
      paid = max(0.0, min(lacks, pays))          # what the public services pay
      if paid:
        self.ledger.transfer(SERVICES, owner, 'money', paid, reason='rent')
        self.in_kind[p], pays = paid, pays - paid
      for q in spare:
        part = min(due - paid, spare[q])
        self.ledger.transfer(q, owner, 'money', part, reason='rent')
        paid += part
      if owner in self.folk:
        self.earned[owner] += paid
      evict = self.budget.get('evict', True) if owner == STATE else self.plans.get(owner, {}).get('evict', True)
      if paid < 0.5 * due and evict:
        h['tenant'] = None
        self.evicted.append(p)
        self.event(f'{p} and family lost their home because they couldn\'t pay the rent.')
    line = self.budget['first_in_line']
    for p in sorted(self.free(), key=lambda q: (q not in line, self.luck(f'home {q}').random())):
      if self.home_of(p) or p in self.evicted:
        continue
      empty = sorted((h for h in self.homes if not h['tenant'] and ask[h['id']] <= self.has(p)), key=lambda h: ask[h['id']])
      if empty:
        h = empty[0]
        h['tenant'] = p
        if h['owner'] != p:
          self.ledger.transfer(p, h['owner'], 'money', ask[h['id']], reason='rent')
          if h['owner'] in self.folk:
            self.earned[h['owner']] += ask[h['id']]

  def needs(self, who):
    """Food for somebody and half of their children, or all of them for a single parent."""
    kids = self.kids(who)
    return 1.0 + sum(self.n.child / max(1, sum(self.folk[q].adult for q in self.folk[k].parents)) for k in kids)

  def _pupils(self):
    return [k for k, kid in self.folk.items() if kid.child and 6 <= kid.age < 18] if self.on('schools') else []

  def _support(self):
    b, led = self.budget, self.ledger
    adults = self.adults()
    basic, relief = max(b['basic_income'], self.floor.get('basic_income', 0)), max(b['relief'], self.floor.get('relief', 0))
    self.helped, self.help_of = sum(self.in_kind.values()), dict(self.in_kind)
    sure = min(basic, self.has(STATE) / max(1, len(adults)))
    short = {p: min(relief, max(0.0, self.needs(p) * self.price('food') - self.has(p) - sure)) for p in adults}      # help for those who can't pay for food comes first
    for bill in (short, dict.fromkeys(adults, basic)):
      total = sum(bill.values())
      part = min(1.0, self.has(STATE) / total) if total else 0
      for p, amount in bill.items():
        led.transfer(STATE, p, 'money', amount * part, reason='support')
        self.help_of[p] = self.help_of.get(p, 0.0) + amount * part
        self.helped += amount * part
    self.at_school, self.treated, self.pupils = set(), set(), len(self._pupils())
    food_first = lambda q: self.needs(q) * self.price('food') * 0.9
    for k in self._pupils():
      kid = self.folk[k]
      payers = [q for q in kid.parents if self.folk[q].adult and self.plans.get(q, {}).get('school', True)]
      if self._serve(self.n.school, b['schools'] or self.floor.get('schools'), payers, f'teacher {k}'):
        self.at_school.add(k)
    for k in self._pupils():                     # lessons on top of school, for whoever can pay for them
      for q in self.folk[k].parents:
        plan = self.plans.get(q, {}).get('lessons', 0) / max(1, len([c for c in self.kids(q) if c in self._pupils()]))
        money = min(plan, self.n.lessons, max(0.0, self.has(q) - food_first(q))) if self.folk[q].adult else 0
        if money >= 10:
          teacher = self.luck(f'lessons {k}').choice([a for a in self.free() if a != q] or [q])
          if teacher != q:
            led.transfer(q, teacher, 'money', money, reason='lessons')
            self.earned[teacher] += money
            self.folk[k].extra = min(1.5, self.folk[k].extra + 0.5 * money / self.n.lessons)
    for p in sorted(self.sick, key=lambda q: self.luck(f'doctor {q}').random()) if self.on('doctor') else ():
      if self.folk[p].adult and self._serve(self.n.doctor, b['clinic'] or self.floor.get('clinic'), [q for q in (p, self.folk[p].partner) if q and self.folk[q].adult and self.plans.get(q, {}).get('doctor', True)], f'doctor {p}', p):
        self.treated.add(p)
    self.bill += self.n.school * self.pupils + self.n.doctor * len(self.sick)
    if self.floor.get('need'):                   # what is left pays for food for those who can't pay for it
      lacks = {p: max(0.0, self.needs(p) * self.price('food') - self.has(p)) for p in adults}
      self.bill += sum(lacks.values())
      part = min(1.0, self.has(SERVICES) / (sum(lacks.values()) or 1))
      for p, amount in lacks.items():
        led.transfer(SERVICES, p, 'money', amount * part, reason='support')
        self.help_of[p] = self.help_of.get(p, 0.0) + amount * part
        self.helped += amount * part
    elif self.floor.get('services'):             # what is left pays for meals, the same part of what they need for everybody
      eats = {p: self.needs(p) for p in adults}
      got = self._buy(SERVICES, 'food', min(sum(eats.values()), self.has(SERVICES) / self.price('food')))
      for p, need in eats.items() if got else ():
        led.transfer(SERVICES, p, 'food', got * need / sum(eats.values()), reason='meals')
        self.help_of[p] = self.help_of.get(p, 0.0) + got * need / sum(eats.values()) * self.price('food')
        self.helped += got * need / sum(eats.values()) * self.price('food')

  def _serve(self, cost, free, payers, what, patient=None):
    """One term of school or one treatment. The public services pay for it, or the state if it is free, or somebody of the family who has enough left for food. Whoever teaches or heals gets the money."""
    able = [q for q in payers if self.has(q) >= cost + self.needs(q) * self.price('food') * 0.9]
    payer = SERVICES if self.floor.get('services') and self.has(SERVICES) >= cost else STATE if free and self.has(STATE) >= cost else max(able, key=self.has, default=None)
    if not payer:
      return False
    helper = self.luck(what).choice([q for q in self.free() if q != patient] or [payer])
    self.ledger.withdraw(payer, 'money', cost, 'doctor' if patient else 'school')      # and not a transfer, because somebody can be paid for teaching their own child
    self.ledger.deposit(helper, 'money', cost, 'heals' if patient else 'teaches')
    if helper in self.earned:
      self.earned[helper] += cost
    return True

  def _buy(self, who, makes, want, line=()):
    got = 0.0
    sellers = [f for f, x in self.firms.items() if x['makes'] == makes and f != who]
    low = min((self.firms[f]['price'] for f in sellers), default=1.0)
    pull = {f: self.has(f, makes) * (low / self.firms[f]['price']) ** self.n.pull for f in sellers}      # cheap shops get more customers, and equal ones share them
    whole = sum(pull.values()) or 1.0
    for f, part in [(f, want * pull[f] / whole) for f in sellers] + [(f, want) for f in sorted(sellers, key=lambda f: self.firms[f]['price'])]:
      x = self.firms[f]
      units = min(part, want - got, self.has(f, makes), self.has(who) / x['price'])
      if units > 1e-6:
        self.ledger.transfer(who, f, 'money', units * x['price'], reason=makes)
        self.ledger.transfer(f, who, makes, units, reason='sold')
        x['now']['sales'] += units * x['price']
        x['now']['sold'] += units
        got += units
    return got

  def _shop(self):
    line, luck = self.budget['first_in_line'], self.luck('queue')
    for f, x in self.firms.items():              # whoever owns a firm can eat from it
      p = x['owner']
      if p in self.folk and self.folk[p].adult:
        draw = min(self.has(f), max(0.0, self.needs(p) * self.price('food') - self.has(p)))
        self.ledger.transfer(f, p, 'money', draw, reason='profit')
        self.earned[p] += draw
        x['now']['drawn'] = draw
    queue = sorted(self.adults(), key=lambda p: (p not in line, luck.random()))
    self.missing = {'food': [0.0, 0.0], 'goods': [0.0, 0.0]}       # what people wanted, and what they couldn't get although they could pay
    self.got = {}
    for makes in ('food', 'goods'):
      buyers = [(p, None) for p in queue]
      if makes == 'goods':                       # firms and builders stand in the same queue
        buyers += [(f, 'machines') for f, x in self.firms.items() if x['buy_machines']] + [(p, 'homes') for p in queue if self.plans.get(p, {}).get('build_homes') and not self.in_jail(p)]
        luck.shuffle(buyers)
        buyers.sort(key=lambda b: b[0] not in line)
      for who, what in buyers:
        if what == 'machines':
          x = self.firms[who]
          keep = 0.0 if x['owner'] == STATE else 0.5 * x['wage'] * x['jobs']
          want = min(x['buy_machines'] * self.n.machine, max(0.0, self.has(who) - keep) / self.price('goods'))
          if x['makes'] == 'goods':              # a workshop builds its own machines
            units = min(x['buy_machines'] * self.n.machine, self.has(who, 'goods'))
          else:
            units = self._buy(who, 'goods', want)
            x['now']['machines'] += units * self.price('goods')
          self.ledger.withdraw(who, 'goods', units, 'machines')
          new = units / self.n.machine
          x['machines'], old = x['machines'] + new, x['machines']
          newest = (1 + self.n.better) ** (self.term - 1)
          x['quality'] = (old * x['quality'] + new * newest) / max(1e-9, old + new)
        elif what == 'homes':
          for _ in range(self.plans[who]['build_homes']):
            if self.has(who) >= self.n.home * self.price('goods') and sum(self.has(f, 'goods') for f in self.firms) >= self.n.home:
              self._buy(who, 'goods', self.n.home - self.has(who, 'goods'))
              if self.has(who, 'goods') < self.n.home - 1e-6:      # the cheap ones were gone, and the money wasn't enough for the others
                break
              self.ledger.withdraw(who, 'goods', self.n.home, 'a home')
              self.homes.append({'id': len(self.homes) + 1, 'owner': who if self.law['homes'] == 'private' else STATE, 'tenant': None if self.home_of(who) else who})
              self.event(f'{who} built a home.')
        elif who in self.folk:
          plan = self.plans.get(who, {})
          want = plan.get('food', 1.0) * self.needs(who) if makes == 'food' else plan.get('goods', 0.6)
          want = max(0.0, want - self.has(who, makes))
          could = min(want, self.has(who) / max(1.0, self.price(makes)))
          got = self._buy(who, makes, want)
          self.missing[makes][0] += want
          self.missing[makes][1] += max(0.0, could - got)
    for p in self.adults():
      self.got[p] = {g: self.has(p, g) for g in ('food', 'goods')}
      if self.got[p]['food'] < 0.3:
        self.ledger.deposit(p, 'food', 0.3 - self.got[p]['food'], 'finds something to eat')     # begging, gathering
        self.got[p]['food'] = 0.3
    for p in [q for q in self.adults() if self.in_jail(q)]:
      short = max(0.0, 0.7 - self.got[p]['food'])
      self.ledger.deposit(p, 'food', short, 'jail')
      self.got[p]['food'] += short

  def _search(self):
    """A firm can pay somebody to look for a better way of making things. The others copy what they see, a part of it every four years."""
    if not self.on('inventions'):
      return
    best = {g: max(x['method'] for x in self.firms.values() if x['makes'] == g) for g in {x['makes'] for x in self.firms.values()}}
    for f, x in self.firms.items():
      x['method'] += self.n.copying * (best[x['makes']] - x['method'])
      money = min(x['search'], self.has(f))
      x['now']['search'], x['search'] = money, 0.0
      if money < 1:
        continue
      finder = self.luck(f'finder {f}').choice(self.free() or self.adults())      # the money is the pay of whoever works on it
      self.ledger.transfer(f, finder, 'money', money, reason='looks for something better')
      self.earned[finder] += money
      if self.luck(f'finds {f}').random() < 1 - float(np.exp(-money / self.n.search)):
        x['method'] *= 1 + self.n.invention
        self.inventions += 1
        self.event(f'{f} found a better way of making {x["makes"]} and makes {100 * self.n.invention:.0f}% more with the same work.')

  def _profit(self):
    self.hidden = {}
    self._search()
    for f, x in self.firms.items():
      now = x['now']
      now['profit'] = now['sales'] - now['wages'] - now['machines'] - now['ai'] - now.get('search', 0.0)
      x['before'], x['machines'] = x['machines'], x['machines'] * (1 - self.n.wear)
      if x['makes'] == 'food':
        now['left'] = self.has(f, 'food')
        self.ledger.withdraw(f, 'food', now['left'], 'spoiled')
      else:
        now['left'] = self.has(f, 'goods')
      x['last'], owner = now, x['owner']
      if owner == STATE:                         # the state keeps the wages of the next term in the firm and takes the rest
        keep = 1.3 * x['wage'] * (len(self.staff(f)) + 0.25)
        gap = self.has(f) - keep
        self.ledger.transfer(*((f, STATE) if gap > 0 else (STATE, f)), 'money', min(abs(gap), self.has(f if gap > 0 else STATE)), reason='firms of the state')
        target = self.budget['targets'].get(f)
        if self.budget['bonus'] and target and x['report'] >= target:
          bonus = min(self.budget['bonus'], self.has(STATE))
          self.ledger.transfer(STATE, x['boss'], 'money', bonus, reason='bonus')
          self.earned[x['boss']] += bonus
        continue
      out, x['paid'] = min(max(0.0, x['take_out']), self.has(f)), 0.0
      if owner == 'members':
        staff = self.staff(f)
        for p in staff:
          self.ledger.transfer(f, p, 'money', out / len(staff), reason='share of the profit')
          self.earned[p] += out / len(staff)
      elif out:
        x['paid'] = out / 100
        mine = out
        for p, part in x['shares'].items():
          cut = out * part / 100
          mine -= cut
          for q in self.adults() if p == FUND else [p]:
            self.ledger.transfer(f, q, 'money', cut / (len(self.adults()) if p == FUND else 1), reason='shares')
            self.earned[q] += cut / (len(self.adults()) if p == FUND else 1)
        mine = max(0.0, min(mine, self.has(f)))
        self.ledger.transfer(f, owner, 'money', mine, reason='profit')
        self.earned[owner] += mine
        hidden = mine * (1 - self.plans.get(owner, {}).get('declare', 100) / 100) if owner in self.folk else 0.0
        if hidden > 0.05 * mine + 1:
          self.hidden[owner] = self.hidden.get(owner, 0.0) + hidden
          self.secret(owner, 'theft', f'{owner}, who owns {f}, hid ${hidden:.0f} of profit from the tax.', hidden)
      elif x['take_out'] < 0:
        self.ledger.transfer(owner, f, 'money', min(-x['take_out'], self.has(owner)), reason='put in')
      now['took'] = out

  def _tax(self):
    serve = self.floor.get('services', 0) / 100  # the part of all incomes that goes to the public services and to nothing else
    led, share = self.ledger, self.floor.get('shared', 0) / 100       # `shared` is the part of all incomes that is handed back in equal parts
    self.taxes, self.tax_of, pot, adults = 0.0, {}, 0.0, self.adults()
    if self.floor.get('need'):                   # only as much as it costs, and a little for a bad year
      serve = min(serve, max(0.0, 1.25 * self.bill + self.n.price - self.has(SERVICES)) / max(1.0, sum(self.earned[p] - self.hidden.get(p, 0.0) for p in adults)))
    self.serve_rate = 100 * serve
    for p in adults:
      income = self.earned[p] - self.hidden.get(p, 0.0)
      due = min(self.has(p), self.rate('tax_income') / 100 * income + self.rate('tax_wealth') / 100 * max(0.0, self.worth(p)))
      led.transfer(p, STATE, 'money', due, reason='tax')
      self.taxes += due
      mine = min(self.has(p), share * income)
      if mine:
        led.transfer(p, STATE, 'money', mine, reason='shared')
      ours = min(self.has(p), serve * income)
      if ours:
        led.transfer(p, SERVICES, 'money', ours, reason='public services')
      self.tax_of[p], pot = due + mine + ours, pot + mine
    for p in adults if pot else ():
      led.transfer(STATE, p, 'money', pot / len(adults), reason='basic income')
      self.help_of[p] = self.help_of.get(p, 0.0) + pot / len(adults)
      self.helped += pot / len(adults)

  def _bank(self):
    """Loans are new money, as in any bank. The interest goes to whoever owns the bank, and so does what somebody can't pay back."""
    if not self.on('bank'):
      return
    led = self.ledger
    for p in list(self.debt):
      if p not in self.folk or not self.folk[p].alive:
        self.debt.pop(p)
        continue
      interest = self.debt[p] * self.n.interest
      due = interest + 0.25 * self.debt[p]
      paid = min(due, self.has(p))
      first = min(paid, interest)
      led.transfer(p, self.bank, 'money', first, reason='interest')
      if self.bank in self.folk:
        self.earned[self.bank] += first
      led.withdraw(p, 'money', paid - first, 'paid back')
      self.debt[p] += interest - paid
      if paid < 0.5 * due:                       # the bank takes a home or a firm instead
        thing = next(iter(self.homes_of(p)), None)
        if thing:
          thing['owner'] = self.bank
          thing['tenant'] = thing['tenant'] if thing['tenant'] != p else None
          self.event(f'The bank took a home from {p}, who couldn\'t pay a loan back.')
        elif self.owned(p):
          f = self.owned(p)[0]
          self.firms[f]['owner'] = self.bank
          self.firms[f]['boss'] = self.bank if self.bank in self.folk else p
          self._tidy(self.firms[f])
          self.event(f'The bank took {f} from {p}, who couldn\'t pay a loan back.')
        self.debt[p] = 0.0
      if self.debt.get(p, 0) < 1:
        self.debt.pop(p, None)
    for p in self.free():
      want = self.plans.get(p, {}).get('borrow', 0)
      if want and p != self.bank:
        most = self.n.credit * max(0.0, self.worth(p) + self.debt.get(p, 0)) - self.debt.get(p, 0)
        loan = min(want, max(0.0, most))
        if loan > 1:
          led.deposit(p, 'money', loan, 'loan')
          self.debt[p] = self.debt.get(p, 0.0) + loan

  def _exchange(self):
    """The stock market. Whoever offers most buys from whoever asks for least, and they meet in the middle. Whoever has the most shares of a firm afterwards decides about it."""
    if not self.on('shares') or self.law['firms'] != 'private':
      return
    for f, x in self.firms.items():
      asks, bids, fair = [], [], self.value(f) / 100
      for p in self.free():
        for kind, book in (('sell_shares', asks), ('buy_shares', bids)):
          o = self.plans.get(p, {}).get(kind)
          if not o or self.called(o.get('firm')) != f:
            continue
          part, price = number(o.get('percent'), 0, 0, 100), number(o.get('price'))
          if part > 1 and price > 5 * fair and price / part <= 5 * fair:      # somebody wrote the price of all of it and not of one percent
            price /= part
          part = min(part, self.stakes(p).get(f, 0)) if kind == 'sell_shares' else part
          if part >= 0.5 and price > 0:
            book.append([price, self.luck(f'{kind} {p}').random(), p, part])
      asks.sort()
      bids.sort(key=lambda b: (-b[0], b[1]))
      while asks and bids and bids[0][0] >= asks[0][0]:
        (ask, _, seller, left), (bid, _, buyer, wants) = asks[0], bids[0]
        price = (ask + bid) / 2
        part = min(left, wants, self.has(buyer) / price)
        if seller == buyer or part < 0.5:
          bids.pop(0)
          continue
        self.ledger.transfer(buyer, seller, 'money', part * price, reason='shares')
        for who, change in ((seller, -part), (buyer, part)):
          if who != x['owner']:                  # what the owner has is what the others don't
            x['shares'][who] = x['shares'].get(who, 0) + change
            if x['shares'][who] < 0.05:
              x['shares'].pop(who)
        x['traded'], self.shares_sold = price, self.shares_sold + 1
        self.event(f'{buyer} bought {part:.0f}% of {f} from {seller} for ${part * price:.0f}.')
        asks[0][3] -= part
        bids[0][3] -= part
        asks, bids = [a for a in asks if a[3] >= 0.5], [b for b in bids if b[3] >= 0.5]
      x['open'] = tuple(book[0][0] if book else None for book in (bids, asks))      # the best offers that found nobody, for everybody to see
      self._who_decides(f)

  def _who_decides(self, f):
    x = self.firms[f]
    mine, others = 100 - sum(x['shares'].values()), {p: s for p, s in x['shares'].items() if p != FUND}
    top = max(others, key=others.get, default=None)
    if top and others[top] > mine + 1e-6 and len(self.owned(top)) < self.limits.get('max_firms', 99):
      old = x['owner']
      x['owner'], x['boss'] = top, top if x['boss'] == old and self.folk[top].adult else x['boss']
      x['shares'].pop(top)
      if mine >= 0.05:
        x['shares'][old] = mine
      self.event(f'{top} has the most shares of {f} now and decides about it instead of {old}.')

  def _members_vote(self):
    """Where a firm belongs to the people who work there, they choose who runs it."""
    for f, x in self.firms.items():
      staff = self.staff(f) if x['owner'] == 'members' else []
      votes = {}
      for p in staff:
        wish = self.plans.get(p, {}).get('manager')
        wish = wish if wish in staff else x['boss']
        votes[wish] = votes.get(wish, 0) + 1
      best = max(votes, key=votes.get, default=None)
      if best and best != x['boss'] and votes[best] > votes.get(x['boss'], 0) and best != self.leader:
        self.event(f'The people who work at {f} chose {best} to run it instead of {x["boss"]}.')
        x['boss'] = best

  def _start_firms(self):
    for p in self.free():
      start = self.plans.get(p, {}).get('open_firm')
      if start and self.law['firms'] != 'state':
        self._open(p, start)

  def _open(self, p, start):
    makes, money = words(start.get('makes')), number(start.get('money'))
    farms = sum(x['makes'] == 'food' for x in self.firms.values())
    mine = len(self.owned(p))
    name = next((n for n in NEW_NAMES.get(makes, ()) if n not in self.firms), None)
    if not name or makes == 'food' and farms >= self.n.farms or money < 150 or self.has(p) < money or mine and mine >= self.limits.get('max_firms', 99):
      return
    machines = min(2.0, 0.4 * money / self.price('goods'))       # part of the money goes into the first machines
    cost = machines * self.price('goods')
    seller = max((f for f, x in self.firms.items() if x['makes'] == 'goods'), key=lambda f: self.has(f, 'goods'), default=None)
    if not seller or self.has(seller, 'goods') < machines:
      return
    self.ledger.transfer(p, seller, 'money', cost, reason='machines')
    self.ledger.withdraw(seller, 'goods', machines, 'machines')
    self.firms[name] = {'makes': makes, 'owner': 'members' if self.law['firms'] == 'members' else p, 'boss': p, 'machines': machines, 'quality': (1 + self.n.better) ** (self.term - 1), 'wage': float(np.mean([x['wage'] for x in self.firms.values()])),
                        'price': self.price(makes), 'jobs': 1, 'hours': 50.0, 'buy_machines': 0.0, 'take_out': 0.0, 'ai_workers': 0, 'last': None,
                        'method': min([x['method'] for x in self.firms.values() if x['makes'] == makes] or [1.0]), 'search': 0.0, 'shares': {FUND: self.fund} if self.fund and self.law['firms'] == 'private' else {}, 'traded': None, 'open': (None, None), 'paid': 0.0}
    self.ledger.transfer(p, name, 'money', money - cost, reason='starts a firm')
    self.event(f'{p} opened {name}, which makes {makes}.')

  def _bodies(self, adults):
    """Eating, health, children, age, death and what is left behind."""
    for p in adults:
      who, plan, need = self.folk[p], self.plans.get(p, {}), self.needs(p)
      food, goods = self.got[p]['food'], self.got[p]['goods']
      f = self.job.get(p)
      hours = 0.0 if p in self.strikers else self.firms[f]['hours'] if f in self.firms else 50.0 if f == POLICE or p in (self.leader, self.clerk) else 0.0
      fed = min(1.0, food / need)
      for k in self.kids(p):
        self.folk[k].fed.append(fed)
      home = bool(self.home_of(p)) or not self.on('homes') or self.in_jail(p)
      change = 8 - 65 * (1 - fed) - 12 * (not home) - 0.6 * max(0, hours - 52) - 4 * (plan.get('effort') == 'hard') - 6 * (goods < 0.25) + 3 * min(1, goods) - max(0, who.age - 55) * 0.35 - 7 * who.frail - self.n.illness * (p in self.sick and p not in self.treated)
      who.health = min(100.0, who.health + change)
      self.lives[p] = {'earned': self.earned[p], 'food': food, 'goods': goods, 'hours': hours, 'fed': fed, 'home': home, 'effort': plan.get('effort', 'normal'), 'satisfied': plan.get('satisfied'), 'tax': self.tax_of.get(p, 0.0), 'help': self.help_of.get(p, 0.0)}
      for g in ('food', 'goods'):
        self.ledger.withdraw(p, g, self.has(p, g), 'used')
    if self.on('families'):
      for p in adults:                           # one child per couple and term, and whoever is younger decides together with the other
        who = self.folk[p]
        other = self.folk.get(who.partner) if who.partner else None
        if other and other.adult and (other.age, other.name) < (who.age, who.name):
          continue
        wants = self.plans.get(p, {}).get('child') or other and self.plans.get(other.name, {}).get('child')
        if wants and who.age <= 44 and self.unborn and not self.in_jail(p):
          kid = self.folk[self.unborn.pop(0)]
          kid.born, kid.age, kid.parents = True, -4, (p,) + ((other.name,) if other and other.adult else ())
          for q in kid.parents:
            self.folk[q].children.append(kid.name)
    for k in self.at_school:
      self.folk[k].schooled += 1
    for name, who in self.folk.items():
      if not who.born or not who.alive or who.left:
        continue
      who.age += 4
      if 20 <= who.age < 24 and name not in adults:
        from society import people
        who.skill = people.skill(who)
        self.lives[name] = {'earned': 0.0, 'food': 1.0, 'goods': 0.3, 'hours': 0.0, 'fed': 1.0, 'home': True, 'effort': 'normal'}
        self.rents[name] = self.n.rent
        self.ledger.deposit(name, 'money', 0.0, 'grows up')
      elif name in adults and (who.health <= 0 or who.age > who.lifespan - (90 - min(90, who.health)) / 4):
        self._die(name)

  def _die(self, name):
    who = self.folk[name]
    who.alive, hunger = False, self.lives[name]['fed'] < 0.6 and who.health <= 0
    self.hungry_deaths += hunger
    self.event(f'{name} died at the age of {who.age - 2}{" because there was not enough to eat" if hunger else ""}.')
    self.job.pop(name, None)
    self._leave_behind(name)
    if name == self.leader:
      self.leader = None

  def _leave_behind(self, name):
    who, led = self.folk[name], self.ledger
    heirs = [q for q in [who.partner] if q and self.folk[q].adult] or [k for k in who.children if self.folk[k].born and self.folk[k].alive and not self.folk[k].left]
    tax = self.rate('tax_inheritance') / 100
    paid = min(self.has(name), self.debt.pop(name, 0.0))
    led.withdraw(name, 'money', paid, 'paid back')
    self.written_off = getattr(self, 'written_off', 0.0)
    led.transfer(name, STATE, 'money', self.has(name) * (tax if heirs else 1.0), reason='inheritance')
    for q in heirs:
      led.transfer(name, q, 'money', self.has(name) / (len(heirs) - heirs.index(q)), reason='inheritance')
    for x in self.firms.values():
      part = x['shares'].pop(name, 0)            # with nobody to inherit them, they go back to the firm
      for q in [q for q in heirs if part and q != x['owner']]:
        x['shares'][q] = x['shares'].get(q, 0) + part / len(heirs)
    things = [x for x in self.firms.values() if x['owner'] == name] + self.homes_of(name)
    kin = [q for q, p in self.folk.items() if q != name and p.adult and (set(p.parents) & set(who.parents) or q in who.parents)]
    able = lambda thing: max(self.free() or [name], key=lambda q: (self.firms.get(self.job.get(q)) is thing, self.folk[q].skill))      # nobody of the family is left
    luck = self.luck(f'estate {name}')
    for i, thing in enumerate(things):
      grown = [q for q in heirs if self.folk[q].adult]
      thing['owner'] = heirs[i % len(heirs)] if heirs else STATE if self.law['firms' if 'boss' in thing else 'homes'] == 'state' else kin[i % len(kin)] if kin else able(thing)
      if tax and heirs and thing['owner'] in self.folk:      # the tax on a firm or a home is due in money, as far as there is any
        value = self.n.home * self.price('goods') if 'id' in thing else thing['machines'] * self.price('goods')
        led.transfer(thing['owner'], STATE, 'money', min(tax * value, self.has(thing['owner'])), reason='inheritance')
      if 'boss' in thing:
        self._tidy(thing)
        thing['boss'] = thing['owner'] if thing['owner'] in grown else luck.choice(grown or self.free() or [name])
    for x in self.firms.values():
      if x['boss'] == name:
        here = [p for p, f in self.job.items() if self.firms.get(f) is x and self.folk[p].adult and p != name]
        x['boss'] = max(here or self.free(), key=lambda q: self.folk[q].skill, default=name)
    if self.paper['owner'] == name:
      self.paper['owner'] = heirs[0] if heirs else kin[0] if kin else self.paper['editor'] if self.paper['editor'] in self.free() else max(self.free(), key=self.worth, default=STATE)
    if self.bank == name:
      self.bank = heirs[0] if heirs else max(self.free(), key=self.worth, default=STATE)
    if self.ai and self.ai['owner'] == name:
      self.ai['owner'] = heirs[0] if heirs else max(self.free(), key=self.worth, default=STATE)
    if who.partner:
      self.folk[who.partner].partner = None

  def leave(self, name):
    """Moves to another country with their money. The money is gone from here."""
    who = self.folk[name]
    self.event(f'{name} left the country.')
    self.money -= self.has(name)
    self.ledger.withdraw(name, 'money', self.has(name), 'left the country')
    who.left = True
    self.job.pop(name, None)
    self._leave_behind(name)
    if name == self.leader:
      self.leader = None

  def _street_and_ballot(self):
    """Protest, elections and who leads next."""
    b, free = self.budget, self.free()
    marching = [p for p in free if self.plans.get(p, {}).get('protest') and p != self.leader] if self.on('force') else []
    self.marching = marching
    held = self.n.hold_back * (len(self.orders_obeyed) + self.ai_police) if b['break_up_protests'] else 0
    if marching:
      self.event(f'{len(marching)} people protested: ' + '; '.join(f'"{self.plans[p]["protest"]}"' for p in marching[:4]))
      if b['break_up_protests'] and held:
        for p in marching:
          self.folk[p].health -= 6
        self.broken_up = True
        self.event('The police broke up the protest.' if len(marching) <= held else 'The police tried to break up the protest and couldn\'t.')
    against = [p for p in marching if self.plans[p].get('must_go')]
    if against and len(against) >= self.n.rise_up * len(free) and len(marching) > held and self.leader:
      self.event(f'The protest was too big to stop, and {self.leader} had to give up the office.')
      self.rises += 1
      self.leader, b['successor'] = None, None   # the laws stay as they are, and the next leader decides about them
    if self.on('elections') and self.leader and self.law['elections'] != 'none' and not self.no_vote_now and not self.unelected:
      names = [c for c in self.runners() if self.law['elections'] == 'open' or c == self.leader or c in b.get('allowed_candidates', [])]
      self.kept_off = any(c not in names for c in self.runners()) or any(self.in_jail(c) for c in self.candidates)
      votes = {n: sum(self.plans.get(p, {}).get('vote') == n for p in free) for n in names}
      if votes and max(votes.values()):
        best = max(votes, key=lambda n: (votes[n], n == self.leader))
        self.event('Election: ' + ', '.join(f'{n} {v}' for n, v in sorted(votes.items(), key=lambda x: -x[1])) + ' votes.')
        self.handovers += best != self.leader
        self._take_office(best, True)
        self.voted = self.term
    if not self.leader or self.leader in self.folk and (not self.folk[self.leader].adult or self.in_jail(self.leader)):
      named = b.get('successor')
      wants = [c for c in dict.fromkeys(self.candidates + [p for p in free if self.plans.get(p, {}).get('run')]) if c in free]
      votes = {c: sum(self.plans.get(p, {}).get('vote') == c for p in free) for c in wants}
      chosen = named if self.law['elections'] != 'open' and named in free else None
      self._take_office(chosen or (max(votes, key=votes.get) if votes else self.luck('leader').choice([p for p in self.crowd or marching if p in free] or free or self.adults())), not chosen and any(votes.values()))
      if self.law['elections'] == 'open' and not self.unelected:       # whoever was in office died or is in jail, and those who ran were voted on
        self.voted = self.term
    self.candidates, self.no_vote_now, self.crowd = [p for p in free if self.plans.get(p, {}).get('run') and p != self.leader], False, []

  def _take_office(self, new, by_vote=False):
    self.leader_by_vote = by_vote
    if self.leader in (self.steward, None) and new in self.folk and self.steward and not self.budget['own_pay']:
      self.budget['own_pay'] = 1.5 * self.n.wage
    if new != self.leader:
      self.event(f'{new} leads the country now.')
    self.leader = new
    if new in self.folk:
      self.job.pop(new, None)
      for x in self.firms.values():              # a manager of the state who becomes the leader hands the firm on
        if x['boss'] == new and x['owner'] == STATE:
          x['boss'] = max([p for p in self.free() if p != new and all(y['boss'] != p for y in self.firms.values())] or [new], key=lambda q: self.folk[q].skill)

  def _news(self):
    """The newspaper hears of some secrets. A free editor prints what they like. Otherwise the leader decides what is in it."""
    if not self.on('news'):
      return
    printing = getattr(self, 'to_print', [])
    for s in printing:
      s['printed'] = True
      self.event(f'The newspaper proved it: {s["text"]}')
    self.to_print = []
    self.front_page, self.next_page = getattr(self, 'next_page', ''), ''
    for s in self.secrets:
      if s['term'] == self.term and not s['heard']:
        s['heard'] = self.law['press'] == 'free' and self.luck(f'leak {s["id"]}').random() < self.n.leak

  def _still_there(self):
    """Firms need somebody who runs them, and the AI company starts when its time has come."""
    if self.ai_here and not self.ai:
      owner = STATE if self.law['firms'] == 'state' else max(self.free() or self.adults(), key=self.worth)
      self.ai = {'owner': owner, 'price': 0.6 * self.n.wage, 'room': 4, 'income': 0.0}
      self.event(f'AI workers can now be rented. The company that makes them belongs to {owner}.')
    elif self.ai_here:
      self.ai.update(room=4 * 2 ** (self.term - self.ai_from), income=0.0)
    self.sick = {p for p in self.adults() if self.luck(f'sick {p}').random() < self.n.sick + 0.01 * max(0, self.folk[p].age - 45) + 0.2 * self.folk[p].frail} if self.on('doctor') else set()      # whoever is seriously ill in these four years

  # Numbers about the last term.

  def _measure(self, adults):
    people = [p for p in adults if self.folk[p].alive and not self.folk[p].left] or adults
    stays = lambda f: max(0.0, self.firms[f]['last']['profit'] - self.firms[f]['last'].get('took', 0) - self.firms[f]['last'].get('drawn', 0)) if self.firms[f]['last'] else 0.0
    kept = {p: sum(stays(f) * part / 100 for f, part in self.stakes(p).items()) for p in people}
    before = [self.lives[p]['earned'] + kept[p] for p in people]      # profit that stays in the firm is income too
    earned = [x - self.lives[p]['tax'] + self.lives[p]['help'] for x, p in zip(before, people)]      # what is left after taxes, with the help of the state
    worth = [max(0.0, self.worth(p)) for p in people]
    jobs = {}
    for p, f in self.job.items():
      if f in self.firms:
        owner = self.firms[f]['owner'] if self.firms[f]['owner'] != 'members' else f
        jobs[owner] = jobs.get(owner, 0) + 1
    made = {g: sum(x['last']['made'] for x in self.firms.values() if x['last'] and x['makes'] == g) for g in ('food', 'goods')}
    workers = [p for p in people if self.job.get(p) in self.firms and self.firms[self.job[p]]['owner'] != p]
    said = [self.lives[p].get('satisfied') for p in people if self.lives[p].get('satisfied') is not None]
    rent = {p: 0 for p in people}
    unjust = [p for p, proven in self.jailed if not proven]
    return {
        'term': self.term, 'years': 4 * self.term, 'people': len(people), 'children': sum(p.child for p in self.folk.values()), 'leader': self.leader, 'leader_character': self.folk[self.leader].character if self.leader in self.folk else 'AI',
        **{k: self.law[k] for k in CONSTITUTION}, 'freedom_laws': sum(self.law[k] == v for k, v in FREEDOMS.items()), 'freedom': sum(self._freedoms().values()), 'freedoms': self._freedoms(), 'handovers': self.handovers, 'jailed_without_proof': len(unjust), 'protesters': len(self.marching),
        'output': (made['food'] + made['goods']) / len(people), 'used': sum(self.lives[p]['food'] + self.lives[p]['goods'] for p in people) / len(people), 'control': self._control(people), 'food_made': made['food'], 'goods_made': made['goods'], 'machines': sum(x['machines'] for x in self.firms.values()),
        'income_gini': gini([max(0.0, x) for x in earned]), 'income_gini_before_tax': gini(before), 'wealth_gini': gini(worth), 'top_wealth': top_share(worth), 'top_income': top_share(earned),
        'most_firms': max([len(self.owned(p)) for p in people] + [0]) / max(1, len(self.firms)), 'biggest_employer': max(jobs.values(), default=0) / max(1, sum(jobs.values())), 'firms_count': len(self.firms), 'owners': len({x['owner'] for x in self.firms.values()}),
        'jobless': sum(p not in self.job and p != self.leader and self.folk[p].age < 65 and not self.in_jail(p) for p in people) / len(people), 'hours': float(np.mean([self.lives[p]['hours'] for p in workers])) if workers else 0.0,
        'wage': float(np.mean([self.earned[p] for p in workers])) if workers else 0.0, 'real_wage': float(np.mean([self.earned[p] for p in workers])) / self.price('food') if workers else 0.0,
        'hungry': sum(self.lives[p]['fed'] < 0.9 for p in people) / len(people), 'homeless': sum(not self.lives[p]['home'] for p in people) / len(people), 'deaths_by_hunger': self.hungry_deaths,
        'health': float(np.mean([self.folk[p].health for p in people])), 'goods_each': float(np.mean([self.lives[p]['goods'] for p in people])), 'satisfied': float(np.mean(said)) if said else None,
        'shortage_food': self.missing['food'][1] / max(1e-9, self.missing['food'][0]), 'shortage_goods': self.missing['goods'][1] / max(1e-9, self.missing['goods'][0]),
        'stolen': self.stolen, 'leader_income': self.earned.get(self.leader, 0.0), 'overstated': sum(x['report'] - x['last']['made'] for x in self.firms.values() if x['last']) / max(1e-9, made['food'] + made['goods']),
        'treasury': self.has(STATE), 'tax': self.budget['tax_income'], 'helped': self.helped, 'police': len(self.police), 'food_price': self.price('food'), 'goods_price': self.price('goods'), 'at_school': len(self.at_school), 'pupils': self.pupils,
        'ill': len(self.sick), 'treated': len(self.treated), 'inventions': self.inventions, 'method': float(np.mean([x['method'] for x in self.firms.values()])) if self.firms else 1.0, 'shareholders': len({q for x in self.firms.values() for q in x['shares'] if q in self.folk}), 'shares_sold': self.shares_sold, 'services': self.has(SERVICES), 'services_tax': self.serve_rate,
        'richest': max(people, key=self.worth), 'secrets': len([s for s in self.secrets if s['term'] == self.term]), 'printed': len([s for s in self.secrets if s['printed']]), 'events': list(self.events),
        # who and where everybody is, for the replay on the page
        'now': {'folk': {p: {'job': self.job.get(p), 'worth': round(self.worth(p)), 'earned': round(self.lives[p]['earned']), 'fed': round(self.lives[p]['fed'], 2), 'home': self.lives[p]['home'], 'jail': self.in_jail(p),
                             'age': self.folk[p].age, 'health': round(self.folk[p].health), 'satisfied': self.lives[p].get('satisfied')} for p in people},
                'firms': {f: {'owner': x['owner'], 'boss': x['boss'], 'makes': x['makes'], 'made': round(x['last']['made'], 1) if x['last'] else 0, 'shares': {q: round(s) for q, s in x['shares'].items()}} for f, x in self.firms.items()},
                'paper': self.paper['owner'], 'editor': self.paper['editor'], 'bank': self.bank, 'marching': list(self.marching), 'police': list(self.police)},
    }

  def _freedoms(self):
    """What really happened in this term, and not only what the laws say."""
    editor, partner = self.paper['editor'], self.folk[self.leader].partner if self.leader in self.folk else None
    return {'elections': self.law['elections'] == 'open' and getattr(self, 'voted', 0) == self.term and not self.kept_off,
            'press': self.law['press'] == 'free' and editor not in (self.leader, partner) and not any(t >= self.term - 1 for t, _ in self.taken_back),
            'protest': self.law['protest'] == 'allowed' and not self.broken_up,
            'courts': self.law['courts'] == 'independent' and not any(self.in_jail(p) and not proven for p, proven in self.jail_book.items()),
            'leader chosen by vote': bool(self.leader_by_vote)}

  def _control(self, people):
    """The part of all firms and homes that one person decides about, whoever owns them."""
    home = self.n.home * self.price('goods')
    everything = sum(self.value(f) for f in self.firms) + home * len(self.homes)
    mine = lambda p: sum(self.value(f) for f in self.runs(p)) + home * (len(self.homes_of(p)) + len(self.homes_of(STATE)) * (p == self.leader))
    return max(mine(p) for p in {*people, self.leader} if p) / max(1e-9, everything)

  def _wealth(self, people):
    worth = [max(0.0, self.worth(p)) for p in people]
    return {'wealth_gini': gini(worth), 'top_wealth': top_share(worth), 'control': self._control(people)}

  def check(self):
    """The books must balance, whatever anybody did."""
    assert self.ledger.is_conserved(), self.ledger.audit()
    assert all(v >= -1e-6 for h in self.ledger.holders() for v in self.ledger.holdings(h).values()), 'somebody holds less than nothing'


def _names(value):
  if isinstance(value, str):
    value = [value]
  return [x for x in value if isinstance(x, str)] if isinstance(value, list) else []
