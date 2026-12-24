"""The bank. A loan is new money in the firm's account and a debt of the same size, and paying it back makes both disappear, as in a real bank.

From WonderEcon: one pool of money that the bank can lend, handed out until it is empty, and a rate that comes from outside.
"""
from economy.pieces import Piece, number

BANK = 'the bank'


class Bank(Piece):
  name, plain = 'A bank', 'Firms can borrow what people save, and pay interest for it.'

  def setup(self, e):
    self.debt, self.missed, self.wish = {}, {}, {}
    self.loss, self.interest, self.lent = 0.0, 0.0, 0.0      # what bankrupt firms still owed, and last season's interest and loans

  def pool(self, e):
    return max(0.0, sum(e.has(p) for p in e.people) - sum(self.debt.values()))

  def limit(self, e, f):
    """A firm can owe up to one and a half times what it sold last season, and at least $25. Whoever misses a payment gets nothing new until they pay again."""
    if self.missed.get(f):
      return 0.0
    sales = e.books[f]['sales'] if e.books.get(f) else 0.0
    return min(self.pool(e), max(0.0, max(e.n.first_loan, 1.5 * sales) - self.debt.get(f, 0.0)))

  def lend(self, e, f, amount):
    if amount > 1e-9:
      e.ledger.deposit(f, 'money', amount, 'loan')
      self.debt[f] = self.debt.get(f, 0.0) + amount
      self.lent += amount
    return amount

  def pay_back(self, e, f, amount):
    amount = min(amount, self.debt.get(f, 0.0), e.has(f))
    if amount > 1e-9:
      e.ledger.withdraw(f, 'money', amount, 'loan paid back')
      self.debt[f] -= amount
    return max(0.0, amount)

  def write_off(self, e, f):
    """The firm closes. The bank gets what is left in its account and loses the rest."""
    self.pay_back(e, f, e.has(f))
    lost = self.debt.pop(f, 0.0)
    self.loss += lost
    self.missed.pop(f, None)
    return lost

  def before_hiring(self, e, book):
    self.lent = 0.0
    for f in e.firms:
      want = self.wish.pop(f, 0.0)
      if want > 0:
        self.lend(e, f, min(want, self.limit(e, f)))
      elif want < 0:
        self.pay_back(e, f, -want)

  def after_sales(self, e, book):
    """Every season a firm pays interest and a tenth of what it owes."""
    for f in e.firms:
      debt = self.debt.get(f, 0.0)
      if debt < 1e-9:
        self.missed[f] = 0
        continue
      interest, part = debt * e.n.interest, debt if debt < 1 else debt * e.n.pay_back
      paid = min(interest, e.has(f))
      e.ledger.transfer(f, BANK, 'money', paid, reason='interest')
      book[f]['interest'] = paid
      paid += self.pay_back(e, f, part)
      self.missed[f] = 0 if paid >= interest + part - 1e-6 else self.missed.get(f, 0) + 1

  def after_tax(self, e, book):
    """The interest first covers what the bank lost, and the rest goes to everybody with savings, by how much they have."""
    cover = min(self.loss, e.has(BANK))
    if cover > 0:
      e.ledger.withdraw(BANK, 'money', cover, 'losses covered')
      self.loss -= cover
    self.interest, saved = e.has(BANK), {p: e.has(p) for p in e.people}
    if self.interest > 1e-9 and sum(saved.values()) > 0:
      total = sum(saved.values())
      for p, money in saved.items():
        e.ledger.transfer(BANK, p, 'money', min(self.interest * money / total, e.has(BANK)), reason='interest on savings')

  def created(self):
    return sum(self.debt.values()) + self.loss

  def rules(self, e):
    return (f'The bank keeps everybody\'s money and lends to firms, at most as much as people have saved altogether. A firm pays {100 * e.n.interest:g}% interest and {100 * e.n.pay_back:g}% of the loan back every season, '
            'and the interest goes to the people with savings. A firm that misses a payment gets no new loan, and nobody can take borrowed money out of a firm for themselves.')

  def firm_sees(self, e, f):
    owes, paid = self.debt.get(f, 0.0), e.books[f]['interest'] if e.books.get(f) else 0.0
    return (f'It paid ${paid:.2f} in interest last season. ' if paid >= 0.005 else '') + (f'It owes the bank ${owes:.2f}' if owes else 'It has no debt') + (' and missed its last payment, so it gets no new loan.' if self.missed.get(f) else f', and can borrow up to ${self.limit(e, f):.2f}.')

  def firm_form(self, e, f):
    return '"borrow": <dollars from the bank for this season, 0 for nothing, negative to pay back early>'

  def firm_says(self, e, f, order):
    self.wish[f] = number(order.get('borrow'), low=-1e6)

  def measure(self, e):
    return {'loans': sum(self.debt.values()), 'lent': self.lent, 'bank_losses': self.loss}
