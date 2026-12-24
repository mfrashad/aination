"""Shares: anybody can own a part of a firm, and gets that part of whatever is taken out of it. Only where firms have private owners.

From WonderEcon: the call auction, one price for everybody at which most shares change hands (markets.py). In WonderEcon we found no profit paid out for a share. Here it is
the whole point, because it decides who gets rich when robots do the work. The owner keeps at least 51 of the 100 shares, and keeps running the firm.
"""
from economy import markets
from economy.pieces import Piece, number

ALL, KEEP = 100, 51


def _name(f):
  return f'shares in {f}'


class Shares(Piece):
  name, plain = 'Shares', 'People can buy a part of a firm, and get that part of its profit.'

  def setup(self, e):
    self.price, self.paid, self.orders, self.sold = {}, {}, {}, {}
    for f in e.firms:
      self.issue(e, f)

  def fits(self, e):
    return e.owner == 'private'

  def issue(self, e, f):
    e.ledger.deposit(e.manager[f], _name(f), ALL, 'new shares')
    self.price[f], self.paid[f] = max(0.05, e.has(f) / ALL), 0.0

  def cancel(self, e, f):
    for p in e.people:
      e.ledger.withdraw(p, _name(f), e.has(p, _name(f)), 'the firm closed')
    self.price.pop(f, None)

  def owners(self, e, f):
    return {p: e.has(p, _name(f)) / ALL for p in e.people if e.has(p, _name(f)) > 0}

  def after_tax(self, e, book):
    self.sold = {}
    for f in e.firms:
      self.paid[f] = book[f]['taken'] / ALL
      buyers, sellers = [], []
      for p, (firm, money, shares, price) in self.orders.items():
        if firm == f and price > 0:
          if shares > 0:
            sellers.append((p, price, min(shares, int(e.has(p, _name(f)) - (KEEP if e.manager[f] == p else 0)))))
          elif min(money, e.has(p)) >= price:
            buyers.append((p, price, min(money, e.has(p))))
      price, done = markets.call_auction(buyers, [s for s in sellers if s[2] > 0], self.price[f])
      self._settle(e, f, price, done)
    self.orders = {}

  def _settle(self, e, f, price, done):
    give = [[p, -n] for p, n in done.items() if n < 0]
    for p, n in done.items():
      while n > 0:
        seller, m = give[0][0], min(n, give[0][1])
        e.ledger.transfer(p, seller, 'money', min(m * price, e.has(p)), reason=_name(f))
        e.ledger.transfer(seller, p, _name(f), m, reason='sold')
        n, give[0][1] = n - m, give[0][1] - m
        self.sold[f] = self.sold.get(f, 0) + m
        if not give[0][1]:
          give.pop(0)
    if self.sold.get(f):
      self.price[f] = price

  def rules(self, e):
    return (f'Every firm has {ALL} shares, and whoever owns a share gets a hundredth of the money that the owner takes out of the firm. Anybody can buy and sell shares once a season, and everybody pays the same price for the same firm. '
            f'The owner keeps at least {KEEP} of them and runs the firm.')

  def person_sees(self, e, p):
    mine = [f'{e.has(p, _name(f)):.0f} shares in {f}' for f in e.firms if e.has(p, _name(f))]
    prices = ', '.join(f'{f} ${self.price[f]:.2f} (paid out ${self.paid[f]:.2f})' for f in e.firms)
    return f'{p} owns {" and ".join(mine) if mine else "no shares"}. The last price of a share, and what each share brought last season: {prices}.'

  def person_form(self, e, p):
    return '"shares": {"firm": <name>, "buy_for": <dollars you spend on its shares, 0 for none>, "sell": <how many of your shares you sell, 0 for none>, "price": <the most you pay, or the least you take, per share>}'

  def person_says(self, e, p, choice):
    s = choice.get('shares')
    if isinstance(s, dict) and isinstance(s.get('firm'), str) and s['firm'] in e.firms:
      self.orders[p] = (s['firm'], number(s.get('buy_for')), int(number(s.get('sell'), high=ALL)), number(s.get('price'), high=1000))

  def measure(self, e):
    n = max(1, len(e.firms))
    return {'outside_shares': sum(ALL - e.has(e.manager[f], _name(f)) for f in e.firms) / n, 'shares_sold': sum(self.sold.values())}
