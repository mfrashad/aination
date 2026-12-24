"""New firms, and the end of old ones. Whoever may own a firm may also open one: a private owner, a group of workers, or the state.

It costs the same everywhere: goods for the first tools, and money for the first wages. There is land for two more farms and two more workshops.
A firm closes when its owner wants to, when it can't pay the bank twice in a row, or when nobody has worked there for three seasons.
"""
from economy.pieces import Piece, number

PLACES = {'food': ('North Farm', 'South Farm', 'East Farm', 'West Farm'), 'goods': ('Hill Workshop', 'Lake Workshop', 'River Workshop', 'Forest Workshop')}


class NewFirms(Piece):
  name, plain = 'New firms', 'People can open their own firm, and a firm that fails closes.'

  def setup(self, e):
    self.plans, self.starting, self.closing, self.idle, self.empty, self.news = {}, {}, set(), {}, {}, {}
    self.opened = self.closed = 0

  def place(self, e, good):
    """An empty firm first, because its tools and robots are still there. Then a new place."""
    taken = set(e.firms) | set(self.starting)
    free = [f for f in PLACES[good] if f not in taken]
    return next((f for f in free if f in self.empty), free[0] if free else None)

  def building(self, e, book, queue):
    self.news, self.opened = {}, 0
    for who in ([e.STATE] if e.owner == 'state' else queue):
      plan = self.plans.pop(who, None)
      if plan and (who == e.STATE or who in e.workers):
        self.news[who] = self._open(e, book, who, *plan)
    self.plans = {}

  def _open(self, e, book, who, good, own, loan):
    f, bank = self.place(e, good), e.piece('bank')
    if not f:
      return f'There was no land left for another {_kind(good)}.'
    if who != e.STATE:
      boss = who
    else:                                      # the state picks whoever has no job, the most able first
      boss = max(e.workers, key=lambda p: (not e.job[p], e.skill[p]), default=None)
      if boss is None or boss in {b for _, b in self.starting.values()}:
        return 'Nobody was left to run another firm.'
    own, loan = min(own, e.has(who)), min(loan, e.n.first_loan, bank.pool(e)) if bank else 0.0
    old = self.empty.get(f)
    if old is not None:                        # whoever takes over an empty firm pays what it still owed the bank, up to $20
      price, seller = min(old, 20.0), None
    else:
      seller = min((s for s in e.sellers('goods') if s[2] >= e.n.tools), key=lambda s: s[0], default=None)
      if not seller:
        return f'You couldn\'t open a {_kind(good)}, because there weren\'t {e.n.tools:g} units of goods to buy for the tools.'
      price = seller[0] * e.n.tools
    if own + loan < price:
      return f'You couldn\'t open a {_kind(good)}, because it would have cost ${price:.2f} and you had ${own + loan:.2f}.'
    e.ledger.transfer(who, f, 'money', own, reason='put in')
    if loan > 0:
      bank.lend(e, f, loan)
    if old is not None:
      if price > 0:
        e.ledger.transfer(f, 'the bank', 'money', price, reason='price of an empty firm')
      del self.empty[f]
    else:
      e.sell(seller, f, 'goods', e.n.tools, book, 'tools for a new firm')
      e.ledger.withdraw(f, 'goods', e.n.tools, 'tools')
      e.machines[f] = 1.0
    self.starting[f] = (good, boss)
    self.opened += 1
    return f'{f} opens next season.'

  def next_season(self, e):
    self.closed = 0
    bank = e.piece('bank')
    for f in list(e.firms):
      self.idle[f] = 0 if e.books.get(f) and e.books[f]['made'] > 0 else self.idle.get(f, 0) + 1
      broke = bool(bank and bank.missed.get(f, 0) >= 2)
      if f in self.closing or broke or self.idle[f] >= 3:
        why = 'couldn\'t pay the bank' if broke else 'closed' if f in self.closing else 'had nobody working there for three seasons'
        self._close(e, f, bank, why)
    self.closing = set()
    for f, (good, boss) in self.starting.items():
      if boss in e.workers:                    # somebody can retire between the plan and the start
        e.open(f, good, boss)
      else:
        self.empty[f] = bank.write_off(e, f) if bank else 0.0
        self._share_out(e, f, [boss])
      self.idle[f] = 0
    self.starting = {}

  def _close(self, e, f, bank, why):
    boss, owners = e.manager[f], e.owners(f)
    lost = bank.write_off(e, f) if bank else 0.0
    self._share_out(e, f, owners)
    e.close(f)
    self.empty[f] = lost
    self.closed += 1
    self.news[boss] = self.news[e.STATE] = f'{f} {why}, and doesn\'t exist any more.'

  def _share_out(self, e, f, owners):
    left = e.has(f)
    parts = owners if isinstance(owners, dict) else {p: 1 / len(owners) for p in owners}
    for p, part in parts.items():
      e.ledger.transfer(f, p, 'money', min(left * part, e.has(f)), reason='what was left of the firm')

  def rules(self, e):
    who = {'private': 'Anybody without a firm can open their own farm or workshop and keep the profit.', 'members': 'Anybody without a firm can open a new farm or workshop. It belongs to everybody who works there, like the others.',
           'state': 'The government can open new farms and workshops.'}[e.owner]
    return (f'{who} That takes {e.n.tools:g} units of goods for the tools and enough money for the first wages, and the new firm starts one season later. There is land for four farms and four workshops. '
            'A firm closes when it can\'t pay the bank twice in a row, or when nobody has worked there for three seasons.')

  def _form(self):
    return '"open": <"food" or "goods" to open a new firm, null for no>, "own_money": <dollars of your own that you put into it>, "loan": <dollars you borrow for it, 0 to 25>'

  def person_form(self, e, p):
    return '' if e.owner == 'state' or p not in e.workers else self._form()

  def government_form(self, e):
    return self._form().replace('of your own that you put', 'the government puts').replace('you borrow', 'the bank lends') if e.owner == 'state' else ''

  def firm_form(self, e, f):
    return '"close": <true to close the firm for good, otherwise false>'

  def _plan(self, answer):
    good = answer.get('open')
    return (good, number(answer.get('own_money')), number(answer.get('loan'))) if isinstance(good, str) and good in PLACES else None

  def person_says(self, e, p, choice):
    if e.owner != 'state' and p in e.workers:
      self.plans[p] = self._plan(choice)

  def government_says(self, e, policy):
    if e.owner == 'state':
      self.plans[e.STATE] = self._plan(policy)

  def firm_says(self, e, f, order):
    if order.get('close') is True:
      self.closing.add(f)

  def person_sees(self, e, p):
    return self.news.get(p, '')

  def government_sees(self, e):
    return self.news.get(e.STATE, '')

  def measure(self, e):
    return {'firms': len(e.firms), 'opened': self.opened, 'closed': self.closed}


def _kind(good):
  return 'farm' if good == 'food' else 'workshop'
