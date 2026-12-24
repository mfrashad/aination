"""The mechanisms that can be switched on and off, one file each. To add one, write a class like the ones here and put it into PIECES.

The economy calls every piece at fixed moments of the season (`before_hiring`, `after_work`, ...), and asks it what each player should know and decide.
A piece may ask who owns the firms (`e.owner`), but never which system it is in.
"""


class Piece:
  name, plain = '', ''

  def fits(self, e):           # some mechanisms only make sense for some owners
    return True

  def setup(self, e): ...

  # The season, in this order.
  def before_hiring(self, e, book): ...
  def after_work(self, e, book): ...
  def building(self, e, book, queue): ...
  def after_shopping(self, e, book, got, queue): ...
  def after_sales(self, e, book): ...
  def after_tax(self, e, book): ...
  def next_season(self, e): ...

  # And between the steps.
  def looked_back(self, e): ...                   # the look back at the last season is over
  def decided(self, e): ...                       # the firms and the government have decided
  def happened(self, e, wrong): ...               # somebody in office secretly did something wrong
  def proved(self, e, wrong): ...                 # and a journalist has proved it
  def dismissed(self, e, person): ...             # somebody loses whatever office they hold
  def changed(self, e, old, new, why): ...        # there is another Governor, or none

  # What everybody knows, what each player sees, and the extra lines on their form.
  def rules(self, e): return ''
  def boss_sees(self, e, f): return ''            # before the season, whoever runs a firm looks at the last one. In a state firm that isn't the government
  def firm_sees(self, e, f): return ''
  def person_sees(self, e, p): return ''
  def government_sees(self, e): return ''
  def inspector_sees(self, e): return ''
  def journalist_sees(self, e, name): return ''
  def judge_sees(self, e): return ''
  def boss_form(self, e, f): return ''
  def firm_form(self, e, f): return ''
  def person_form(self, e, p): return ''
  def government_form(self, e): return ''
  def inspector_form(self, e): return ''
  def journalist_form(self, e, name): return ''
  def judge_form(self, e): return ''

  # The answers. Everything that isn't valid counts as "no".
  def boss_says(self, e, f, answer): ...
  def firm_says(self, e, f, order): ...
  def person_says(self, e, p, choice): ...
  def government_says(self, e, policy): ...
  def inspector_says(self, e, answer): ...
  def journalist_says(self, e, name, answer): ...
  def judge_says(self, e, answer): ...

  def measure(self, e): return {}


def number(value, otherwise=0.0, low=0.0, high=1e6):
  if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value:
    return otherwise
  return min(high, max(low, float(value)))


def every():
  from economy.pieces import abroad, bank, court, effort, hiding, inspector, journalist, market, new_firms, office, reports, shares, voting
  return {'bank': bank.Bank, 'new_firms': new_firms.NewFirms, 'market': market.Market, 'shares': shares.Shares, 'abroad': abroad.Abroad,
          'effort': effort.Effort, 'reports': reports.Reports, 'hiding': hiding.Hiding, 'inspector': inspector.Inspector,
          'office': office.Office, 'journalist': journalist.Journalist, 'court': court.Court, 'impeachment': voting.Impeachment, 'elections': voting.Elections}
