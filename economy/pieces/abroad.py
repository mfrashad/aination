"""Another country. Its prices are fixed by the seed and change a little every season, and nothing that happens here moves them.

A ship brings and takes a few units every season. Transport costs a part of the price in both directions, and the government can put a tariff on what comes in.
Money that pays for imports leaves the country, and money from exports comes in. A country that only buys would run out of money, so there is an exchange rate:
the more of its money is abroad, the less it is worth there. Then everything from abroad gets more expensive and exports bring more, and the other way round.
We found nothing to borrow for this one: it is the textbook small open economy.
"""
import random

from economy.pieces import Piece, number

HARBOUR = 'the harbour'
GOODS = ('food', 'goods')


class Abroad(Piece):
  name, plain = 'Trade with another country', 'Shops sell things from abroad, and firms can sell theirs there.'

  def setup(self, e):
    luck = random.Random(f'{e.seed} abroad')
    self.world = {}
    for g, middle in e.n.worth:
      price, self.world[g] = middle * luck.uniform(0.8, 1.2), []
      for _ in range(e.seasons + 2):
        self.world[g].append(price)
        price = min(1.4 * middle, max(0.7 * middle, price * luck.uniform(0.92, 1.08)))
    self.tariff, self.net, self.wish, self.rate = 0.0, 0.0, {}, 1.0
    self._ship(e)
    self.last = None

  def _ship(self, e):
    self.room = {g: e.n.ship for g in GOODS}           # what the ship still brings this season
    self.back = {g: e.n.ship for g in GOODS}           # and what it still takes
    self.bought, self.shipped, self.tariffs = 0.0, 0.0, 0.0          # in dollars

  def price(self, e, good):
    return self.rate * self.world[good][e.season - 1] * (1 + e.n.transport) * (1 + self.tariff)

  def pays(self, e, good):
    return self.rate * self.world[good][e.season - 1] * (1 - e.n.transport)

  def sell(self, e, buyer, good, units, reason):
    """Somebody here buys from abroad."""
    paid = units * self.price(e, good)
    tariff = paid * self.tariff / (1 + self.tariff)
    e.ledger.transfer(buyer, e.STATE, 'money', min(tariff, e.has(buyer)), reason='tariff')
    out = e.ledger.withdraw(buyer, 'money', min(paid - tariff, e.has(buyer)), 'imports')
    e.ledger.deposit(buyer, good, units, reason)
    self.net -= out
    self.room[good] -= units
    self.bought += out
    self.tariffs += tariff

  def after_shopping(self, e, book, got, queue):
    for f in sorted(e.firms, key=lambda f: -self.wish.get(f, 0.0)):
      good = e.firms[f]
      units = min(self.wish.pop(f, 0.0), e.has(f, good), self.back[good])
      if units > 1e-6:
        money = units * self.pays(e, good)
        e.ledger.withdraw(f, good, units, 'exports')
        e.ledger.deposit(f, 'money', money, 'exports')
        self.net += money
        self.back[good] -= units
        self.shipped += money
        book[f]['exports'] = money
        book[f]['sales'] += money
        book[f]['sold'] += units

  def next_season(self, e):
    self.last = {'imports': self.bought, 'exports': self.shipped, 'tariffs': self.tariffs}
    self.rate = (e.money / max(0.05 * e.money, e.money + self.net)) ** e.n.exchange
    self._ship(e)

  def rules(self, e):
    return (f'A ship from another country comes every season. It brings up to {e.n.ship:g} units of food and {e.n.ship:g} units of goods, and takes as much back. The prices over there don\'t depend on what happens here, '
            'but when the country buys more from abroad than it sells there, everything from abroad gets more expensive and exports bring more, and the other way round. The government can put a tariff on what comes in.')

  def person_sees(self, e, p):
    return f'The ship from abroad sells food at ${self.price(e, "food"):.2f} and goods at ${self.price(e, "goods"):.2f} a unit. You always buy from the cheapest seller first.'

  def firm_sees(self, e, f):
    g = e.firms[f]
    return f'Abroad, a unit of {g} would bring it ${self.pays(e, g):.2f}, and the ship from there sells {g} here at ${self.price(e, g):.2f}.'

  def government_sees(self, e):
    now = f'The ship from abroad sells food at ${self.price(e, "food"):.2f} and goods at ${self.price(e, "goods"):.2f}, with a tariff of {100 * self.tariff:.0f}%. Exports bring ${self.pays(e, "food"):.2f} and ${self.pays(e, "goods"):.2f} a unit.'
    return now + (f' Last season the country imported for ${self.last["imports"]:.2f} and exported for ${self.last["exports"]:.2f}, and the tariff brought in ${self.last["tariffs"]:.2f}.' if self.last else '')

  def firm_form(self, e, f):
    return '"export": <units left over at the end of the season that you sell abroad>'

  def government_form(self, e):
    return '"tariff": <percent on what the ship brings, 0 to 100>'

  def firm_says(self, e, f, order):
    self.wish[f] = number(order.get('export'), high=1000)

  def government_says(self, e, policy):
    self.tariff = number(policy.get('tariff'), 100 * self.tariff, high=100) / 100

  def measure(self, e):
    return {'imports': self.bought, 'exports': self.shipped, 'units_imported': sum(e.n.ship - left for left in self.room.values()), 'units_exported': sum(e.n.ship - left for left in self.back.values()), 'tariff': 100 * self.tariff, 'money_from_abroad': self.net, 'exchange_rate': self.rate, 'world_food_price': self.world['food'][e.season - 1], 'world_goods_price': self.world['goods'][e.season - 1]}
