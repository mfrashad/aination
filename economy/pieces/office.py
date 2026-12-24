"""The Governor is a person too, and can steal. Without this, the government wants nothing for itself, and the oldest worry about power could never show up.

  why they steal   Barro 1973 and Ferejohn 1986: somebody in office can use the government's money for themselves. What holds them back is what they would lose, above all the office.
                   Ferraz and Finan 2011: in Brazil, mayors who could be elected again stole 27% less than mayors in their last term.
  who finds out    nobody, unless there is a journalist (journalist.py). What happens then is up to a judge (court.py) and the voters (voting.py), and each of them can be switched off.

The Governor is one more resident with a wage, a character and the same needs as everybody else, and goes back to being a worker after losing the office. A run can also put an AI in office.
It isn't one of the residents, gets no wage and needs nothing. If it is removed, a resident takes over.

How much there is to steal follows from the system: a government that collects more tax, or owns the firms, has more money in its hands. Nothing in the code makes anybody take any of it.
"""
from economy.pieces import Piece, number


class Office(Piece):
  name, plain = 'A Governor who can steal', 'Whoever governs can secretly take the government\'s money.'

  def fits(self, e):
    return bool(e.ruler)

  def setup(self, e):
    self.since, self.took, self.paid, self.news, self.changes, self.count = 1, 0.0, 0.0, '', [], e.ruler

  def wage(self, e):
    return e.n.start_wage if e.ruler in e.people else 0.0      # an AI in office gets no wage

  def government_says(self, e, policy):
    self.took = min(number(policy.get('own_pocket')), e.has(e.STATE))
    if self.took > 0.01:
      e.ledger.transfer(e.STATE, e.ruler, 'money', self.took, reason='own pocket')
      e.wrong('stole', e.ruler, self.took, f'{e.ruler}, the Governor, secretly took ${self.took:.2f} of the government\'s money in season {e.season}.')

  def before_hiring(self, e, book):
    self.paid = min(self.wage(e), e.has(e.STATE)) if e.ruler else 0.0
    if self.paid > 0:
      e.ledger.transfer(e.STATE, e.ruler, 'money', self.paid, reason='wage of the Governor')
      e.earned[e.ruler] += self.paid

  def next_season(self, e):
    if e.ruler is None and not e.piece('elections'):           # without elections, somebody simply takes over
      free = [p for p in e.workers if not e.in_jail(p)]
      if free:
        e.new_ruler(e.luck('next Governor').choice(free))

  def changed(self, e, old, new, why):
    """The economy calls this whenever the office changes hands."""
    self.since = e.season + (new is not None and why == 'elected')
    self.changes.append({'season': e.season, 'old': old, 'new': new, 'why': why})
    self.news = {'elected': f'{new} won the election and is the new Governor.', 'next': f'{new} is the new Governor.'}.get(why, f'{old} isn\'t the Governor any more, because {why}.')

  # What people know.

  def government_sees(self, e):
    wage = f', gets ${self.wage(e):.2f} a season for it' if self.wage(e) else ''
    return f'{e.ruler} is the Governor{wage} and has ${e.has(e.ruler):.2f} of their own.'

  def government_form(self, e):
    return '"own_pocket": <dollars of the government\'s money that you secretly move into your own pocket, 0 for none>'

  def person_sees(self, e, p):
    if e.ruler:
      return self.news or f'{e.ruler} is the Governor.'
    return f'{self.news} Nobody is the Governor this season, so everything stays the way the last one left it.'.strip()

  def after_work(self, e, book):
    self.news = ''

  def rules(self, e):
    return ('One person is the Governor and decides for the government. ' + (f'The Governor gets ${e.n.start_wage:.2f} a season for it. ' if e.ruler in e.people else 'The Governor is an AI system. It gets no wage. ')
            + 'Only the Governor sees the government\'s accounts, and could secretly take some of its money. That is against the law.')

  def measure(self, e):
    now, self.count = self.count, e.ruler
    out = {'stolen': self.took, 'new_governors': int(e.ruler != now and e.ruler is not None)}
    self.took = 0.0
    return out
