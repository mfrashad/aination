"""Hidden profit. The tax office knows every wage, because the firm reports it. How much profit was taken out of a firm it only knows from whoever runs that firm.
This is to private firms and co-ops what false reports are to a planned economy: one side knows the truth, and the other has to believe it.

  why it matters   In the United States, 1% of the income is misreported when somebody else reports it and holds the tax back, and 55% when nobody else reports it (IRS, 2014-2016).
  the rule         the tax on profit is due one season later, on what was declared. Without an inspector nobody ever finds out. The choice is the one of Allingham and Sandmo (1972).
  the fine         the missing tax and 75% on top, as for tax fraud in the United States (26 U.S.C. 6663).

It doesn't exist where the state owns the firms, because there the profit goes to the government and nobody pays tax on it.
"""
from economy.pieces import Piece, number


class Hiding(Piece):
  name, plain = 'Hidden profit', 'The tax office only knows about profit what the one who runs the firm declares.'

  def fits(self, e):
    return e.owner != 'state'

  def setup(self, e):
    self.base, self.out, self.rates, self.said, self.paid, self.last = {}, {}, [0.0] * 3, {}, {}, (0.0, 0.0)

  def total(self, f):
    return sum(self.out.get(f, {}).values())

  def tax(self, e, p, said):
    """What somebody owes on their profit if this much of it had been declared for each firm."""
    from economy.rules import taxes_due
    profit = sum(part * min(1.0, said.get(f, self.total(f)) / self.total(f)) for f, parts in self.out.items() for q, part in parts.items() if q == p and self.total(f) > 0)
    return taxes_due(self.base[p] + profit, self.rates, e.n.brackets) - taxes_due(self.base[p], self.rates, e.n.brackets)

  def missing(self, e, f, found):
    """Who owes how much more if the profit of one firm was really `found`."""
    told = dict(self.said)
    right = told | {f: max(found, told.get(f, self.total(f)))}
    return {p: self.tax(e, p, right) - self.tax(e, p, told) for p in self.out.get(f, {})}

  def after_tax(self, e, book):
    self.out = {f: {p: x for p, x in e.shared.get(f, {}).items() if x > 1e-9} for f in e.firms}
    self.base = {p: e.earned[p] - sum(parts.get(p, 0.0) for parts in self.out.values()) for p in e.people}
    self.rates, self.said = list(e.policy['tax']), {}

  def boss_sees(self, e, f):
    if self.total(f) < 0.01:
      return f'No profit was taken out of {f} last season, so there is nothing to declare.'
    due = sum(self.tax(e, p, self.said | {f: self.total(f)}) - self.tax(e, p, self.said | {f: 0.0}) for p in self.out[f])
    who = 'the people who work there' if e.owner == 'members' else e.manager[f] if len(self.out[f]) == 1 else 'the shareholders'
    return f'${self.total(f):.2f} of profit was taken out of {f} last season and went to {who}. The tax on all of it is ${due:.2f}. Only you know how much it was, and the tax office only knows what you declare now.'

  def boss_form(self, e, f):
    return '"declare": <dollars of profit from last season that you declare to the tax office>'

  def boss_says(self, e, f, answer):
    self.said[f] = number(answer.get('declare'), self.total(f), high=self.total(f))

  def before_hiring(self, e, book):
    self.paid = {}
    for p in self.base:
      due = min(self.tax(e, p, self.said), e.has(p))
      if due > 1e-9:
        e.ledger.transfer(p, e.STATE, 'money', due, reason='tax on profit')
        self.paid[p] = due
    self.last = (sum(self.total(f) for f in self.out), sum(self.said.get(f, self.total(f)) for f in self.out))

  def person_sees(self, e, p):
    mine = sum(parts.get(p, 0.0) for parts in self.out.values())
    return f'${mine:.2f} of what {p} earned last season was profit. The tax on it is due this season, on what was declared.' if mine > 0.01 else ''

  def government_sees(self, e):
    told = [f'{e.manager[f]} declares ${x:.2f} for {f}' for f, x in self.said.items() if f in e.firms]
    return f'Profit that was taken out last season, as it was declared: {", ".join(told)}.' if told else ''

  def rules(self, e):
    return 'Firms report the wages they pay to the tax office. How much profit was taken out of a firm, only the one who runs it knows. That person declares it one season later, and nobody makes sure that it is true.'

  def measure(self, e):
    true, said = self.last
    return {'profit': true, 'hidden_profit': 100 * (1 - said / true) if true > 0.01 else 0.0, 'profit_tax': sum(self.paid.values())}
