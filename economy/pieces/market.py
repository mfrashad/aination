"""The open market, where people trade with each other after the shops have closed.

Anybody can sell what they bought or made at home, and anybody who went without can offer more than the shop price. So when a price in the shops is too low, it
shows here. People without a job can make a little food or a few goods at home, which is far less than they would make in a firm.
From Concordia: its clearing house, where the highest offer meets the lowest asking price and they split the difference (markets.py).
"""
from economy import markets
from economy.pieces import Piece, number

GOODS = ('food', 'goods')


class Market(Piece):
  name, plain = 'An open market', 'People can sell things to each other, and make a little at home when they have no job.'

  def setup(self, e):
    self.home, self.asks, self.limits, self.made, self.deals, self.earned = {}, {}, {}, {}, {g: [] for g in GOODS}, {}

  def after_work(self, e, book):
    self.made = {}
    for p in e.people:
      if e.job[p] or e.boss_of(p) or p in (e.inspector, e.ruler) or e.in_jail(p):
        continue
      good = self.home.get(p) or 'food'
      units = dict(e.n.at_home)[good] * e.labour(p) * (e.today('harvest') if good == 'food' else 1)
      e.ledger.deposit(p, good, units, 'made at home')
      self.made[p] = (good, units)

  def after_shopping(self, e, book, got, queue):
    self.earned = {}
    for good in GOODS:
      bids, asks = [], []
      for p in queue:
        short = e.choices[p][good] - e.has(p, good)
        units, price = self.asks.get(p, {}).get(good, (0.0, 0.0))
        if units > 1e-6 and price > 0:
          asks.append((p, price, min(units, e.has(p, good))))
        elif short > 1e-6 and self.limits.get(p, {}).get(good, 0.0) > 0:
          bids.append((p, self.limits[p][good], short))
      self.deals[good] = markets.clearing_house(bids, [a for a in asks if a[2] > 1e-6], e.has)
      for buyer, seller, units, price in self.deals[good]:
        paid = min(units * price, e.has(buyer))
        e.ledger.transfer(buyer, seller, 'money', paid, reason='open market')
        e.ledger.transfer(seller, buyer, good, min(units, e.has(seller, good)), reason='open market')
        self.earned[seller] = self.earned.get(seller, 0.0) + paid
        self.earned[buyer] = self.earned.get(buyer, 0.0) - paid
    for p in e.people:
      got[p] = {g: e.has(p, g) for g in GOODS}

  def _price(self, good):
    units = sum(d[2] for d in self.deals[good])
    return sum(d[2] * d[3] for d in self.deals[good]) / units if units else None

  def rules(self, e):
    home = dict(e.n.at_home)
    return (f'After the shops close, there is an open market where people trade with each other. Anybody can sell things they bought or made, and buyers and sellers name their own price. '
            f'Somebody without a job makes about {home["food"]:g} units of food or {home["goods"]:g} units of goods at home.')

  def person_sees(self, e, p):
    out = [f'{self.made[p][1]:.1f} units of {self.made[p][0]} were made at home by {p}.'] if p in self.made else []
    if self.earned.get(p):
      out.append(f'{p} {"earned" if self.earned[p] > 0 else "spent"} ${abs(self.earned[p]):.2f} at the open market.')
    return ' '.join(out + [self.government_sees(e)]).strip()

  def government_sees(self, e):
    told = [f'{sum(d[2] for d in self.deals[g]):.1f} units of {g} for ${self._price(g):.2f} each' for g in GOODS if self.deals[g]]
    return f'At the open market, people sold each other {" and ".join(told)} last season.' if told else 'Nobody traded at the open market last season.' if e.season > 1 else ''

  def person_form(self, e, p):
    home = '' if e.boss_of(p) or p in (e.inspector, e.ruler) or e.in_jail(p) else '"make_at_home": <"food" or "goods", in case you have no job>, '
    return (home + '"sell": {"food": [<units>, <lowest price>], "goods": [<units>, <lowest price>]} <what you sell at the open market, 0 units for nothing>, '
            '"pay_up_to": {"food": <dollars>, "goods": <dollars>} <the most you pay per unit at the open market for what you couldn\'t get in the shops>')

  def person_says(self, e, p, choice):
    self.home[p] = choice.get('make_at_home') if choice.get('make_at_home') in GOODS else None
    sell, pay = (choice.get(k) if isinstance(choice.get(k), dict) else {} for k in ('sell', 'pay_up_to'))
    self.asks[p] = {g: (number(v[0], high=100), number(v[1], high=1000)) for g in GOODS for v in [sell.get(g)] if isinstance(v, (list, tuple)) and len(v) == 2}
    self.limits[p] = {g: number(pay.get(g), high=1000) for g in GOODS}

  def measure(self, e):
    return {'market_units': sum(d[2] for g in GOODS for d in self.deals[g]), 'market_food_price': self._price('food'), 'market_goods_price': self._price('goods'), 'made_at_home': sum(v[1] for v in self.made.values())}
