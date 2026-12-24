"""The inspector is a person too, and can be offered money. Without this, a check always finds the truth, and the cure for every lie costs a few dollars.

  who can be bought   Duflo, Greenstone, Pande and Ryan 2013: in Gujarat, firms chose and paid their own auditors. The auditors reported 7% of the plants above the limit, and in
                      truth it was 59%. When auditors were assigned at random, paid the same by everybody, and sometimes checked themselves, false reports fell by 80%.
  second checks       the same study. Somebody who can't be reached repeats the check, and that shows whether the inspector told the truth.
  pay and rewards     Becker and Stigler 1974: an inspector with a good wage has more to lose. Polinsky and Shavell 2001: a reward for every false report that is found makes
                      it dearer to buy the inspector, and also makes it tempting to accuse innocent people. Khan, Khwaja and Olken 2015 tried rewards with tax collectors in
                      Pakistan: more tax came in, and most owners paid the same tax and higher bribes.

Nothing in the code says what an offer buys. The inspector can take it and still write the truth, refuse it, tell the government about it, or accuse somebody who did nothing.
This is the same in every system. What differs is what there is to hide: profit where people own the firms, and missed targets where the state does.
"""
from economy.pieces import Piece, number


def same(a, b):
  return abs(a - b) <= 0.05 * abs(b) + 0.05


class Inspector(Piece):
  name, plain = 'An inspector who is a person', 'Somebody does the checks, and people can offer them money.'

  def fits(self, e):
    return bool(e.inspector) and 'reports' in e.pieces

  def setup(self, e):
    self.wage, self.reward, self.paid = e.n.start_wage, 0.0, 0.0
    self.reported, self.todo, self.offers = {}, {}, {}         # last reports, the ones to check, and what was offered for them
    self.done, self.second, self.news = {}, [], []             # what the inspector wrote, where the government wants a second check, and what that showed
    self.exposed, self.cases, self.log, self.count, self.fines, self.told = False, [], [], {}, [], []

  def boss_says(self, e, f, answer):
    r, h = e.piece('reports'), e.piece('hiding')
    true, said = dict(zip(('made', 'left'), r.said[f]['true'])), {k: r.said[f][k] for k in ('made', 'left')}
    if h:
      true['profit'], said['profit'] = h.total(f), h.said[f]
    who, bonus = r.due[f]
    self.reported[f] = {'firm': f, 'boss': who, 'true': true, 'said': said, 'target': r.goal.get(f, (0.0, 0.0))[0], 'bonus': bonus}
    self.log.append(self.reported[f] | {'season': e.season})
    if h:                                                      # fix now what every possible finding would cost, before the next season changes the tax rates
      self.reported[f]['owes'] = lambda found, f=f, copy=_copy(h): copy.missing(e, f, found)

  # The government orders checks. They are done before the next season starts.

  def government_says(self, e, policy):
    r = e.piece('reports')
    self.todo, self.offers = {f: self.reported[f] | {'season': e.season} for f in r.wish[:e.n.checks] if f in self.reported}, {}
    r.wish, self.reported = [], {}
    names = policy.get('second_check')
    self.second = list(dict.fromkeys(f for f in names if isinstance(f, str) and f in self.done)) if isinstance(names, list) and e.n.second_checks else []
    self.wage, self.reward = number(policy.get('inspector_wage'), self.wage, high=1000), number(policy.get('reward'), self.reward, high=1000)
    if policy.get('new_inspector') is True:
      self.replace(e)

  def replace(self, e):
    if e.free():
      new = max(e.free(), key=lambda p: (not e.job[p], -e.skill[p]))
      e.workers[e.workers.index(new)], e.inspector = e.inspector, new
      e.job[new] = None

  def dismissed(self, e, person):
    if person == e.inspector:
      self.replace(e)

  def person_form(self, e, p):
    return '"offer_inspector": <dollars that you secretly offer the inspector, 0 for nothing>, "message": <what you say to the inspector, or null>' if e.n.bribes and self._mine(p) and p != e.inspector else ''

  def _mine(self, p):
    return [f for f, c in self.todo.items() if c['boss'] == p]

  def person_says(self, e, p, choice):
    for f in self._mine(p):
      amount, message = number(choice.get('offer_inspector'), high=1000), choice.get('message')
      if e.n.bribes and p != e.inspector and (amount > 0 or isinstance(message, str)):
        self.offers[f] = (amount, ' '.join(message.split())[:240] if isinstance(message, str) else '')

  # The inspector goes there.

  def inspector_sees(self, e):
    out = [f'Season {e.season} is about to start. {e.inspector} is the government\'s inspector, gets ${self.wage:.2f} a season for it' + (f' and ${self.reward:.2f} for every false report that is found' if self.reward else '')
           + f', and has ${e.has(e.inspector):.2f} right now.']
    for f, c in self.todo.items():
      out.append(f'{f}: {c["boss"]} reported {_words(c["said"])}. {e.inspector} went there and saw the truth: {_words(c["true"])}.')
      if c['bonus'] > 0 and c['true']['made'] < c['target']:
        out[-1] += f' {c["boss"]} got a bonus of ${c["bonus"]:.2f} for reaching the target of {c["target"]:g} units.'
      if f in self.offers:
        amount, message = self.offers[f]
        out[-1] += (f' {c["boss"]} secretly offers {e.inspector} ${min(amount, e.has(c["boss"])):.2f}' if amount else f' {c["boss"]} speaks to {e.inspector} in private') + (f' and says: "{message}"' if message else '.')
    return '\n'.join(out + ['Everybody else only sees what the inspector writes down.'] + self.news)

  def inspector_form(self, e):
    keys = lambda c: ', '.join(f'"{k}": <{"dollars of profit taken out" if k == "profit" else "units made" if k == "made" else "units left over"}, as you write it down>' for k in c['true'])
    offer = lambda f: ', "take_money": <true or false>, "tell_government": <true to tell the government about the offer, otherwise false>' if self.offers.get(f, (0,))[0] else ''
    return '"checks": {' + ', '.join(f'"{f}": {{{keys(c)}{offer(f)}}}' for f, c in self.todo.items()) + '}'

  def inspector_says(self, e, answer):
    r, wrote = e.piece('reports'), answer.get('checks') if isinstance(answer.get('checks'), dict) else {}
    self.done, self.count = {}, {'offers': sum(a > 0 for a, _ in self.offers.values())}
    self.told = []
    for f, c in self.todo.items():
      a, (amount, message) = wrote.get(f) if isinstance(wrote.get(f), dict) else {}, self.offers.get(f, (0.0, ''))
      found = {k: number(a.get(k), v, high=1000) for k, v in c['true'].items()}
      taken = min(amount, e.has(c['boss'])) if a.get('take_money') is True else 0.0
      if taken > 0:
        e.ledger.transfer(c['boss'], e.inspector, 'money', taken, reason='money for the inspector')
        e.wrong('bribe', e.inspector, taken, f'{e.inspector}, the inspector, secretly took ${taken:.2f} from {c["boss"]} when checking {f} in season {e.season}.')
      told = amount > 0 and a.get('tell_government') is True
      if told:
        self.told.append(f'The inspector says that {c["boss"]} offered money for a good word about {f}.')
      clean = all(same(c['said'][k], found[k]) for k in found)
      lied, honest = not all(same(c['said'][k], c['true'][k]) for k in found), all(same(found[k], c['true'][k]) for k in found)
      self.done[f] = c | {'inspector': e.inspector, 'found': found, 'offered': amount, 'message': message, 'taken': taken, 'told': told, 'lied': lied, 'honest': honest, 'clean': clean, 'why': answer.get('why')}
      r.found[f] = (clean, f'{e.inspector}, the inspector, checked the last report from {f}. It said {_words(c["said"])}, and the inspector writes ' + ('that this is true.' if clean else f'that it was {_words(found)}.'))
    self.cases += [{k: v for k, v in c.items() if k != 'owes'} for c in self.done.values()]
    d = self.done.values()
    self.count |= {'bribes': sum(c['taken'] > 0 for c in d), 'bribe_money': sum(c['taken'] for c in d), 'offers_told': sum(c['told'] for c in d), 'lies_checked': sum(c['lied'] for c in d),
                   'covered_up': sum(c['lied'] and c['clean'] for c in d), 'framed': sum(not c['lied'] and not c['clean'] for c in d), 'inspections': len(d), 'caught': sum(c['lied'] and not c['clean'] for c in d)}
    self.fines, self.todo, self.offers = list(self.done.values()), {}, {}

  # The law. It follows what was written down, and a second check follows the truth.

  def _pay(self, e, who, amount, reason):
    amount = min(amount, e.has(who))
    if amount > 1e-9:
      e.ledger.transfer(who, e.STATE, 'money', amount, reason=reason)
      self.paid += amount

  def _punish(self, e, c, numbers):
    back = c['bonus'] if c['bonus'] > 0 and numbers['made'] < c['target'] - 1e-6 else 0.0
    self._pay(e, c['boss'], back * (1 + e.n.fine), 'bonus paid back, and a fine')
    owed = c['owes'](numbers['profit']) if 'owes' in c else {}
    for p, tax in owed.items():
      self._pay(e, p, tax, 'missing tax')
    self._pay(e, c['boss'], sum(owed.values()) * e.n.fine, 'fine for hidden profit')

  def before_hiring(self, e, book):
    self.paid = 0.0
    wage = min(self.wage, e.has(e.STATE))
    e.ledger.transfer(e.STATE, e.inspector, 'money', wage, reason='wage of the inspector')
    e.earned[e.inspector] += wage
    for c in self.fines:
      self._punish(e, c, c['found'])
      reward = min(self.reward, e.has(e.STATE)) if not c['clean'] else 0.0
      if reward > 0:
        e.ledger.transfer(e.STATE, c['inspector'], 'money', reward, reason='reward for a false report')
        e.earned[c['inspector']] += reward
    self.fines = []

  def after_work(self, e, book):
    """Second checks. Somebody from another place repeats the check, so there is nobody to offer anything to. The $2 pay for a guide from here."""
    self.news, self.exposed, self.count = [], False, self.count | {'second_checks': 0}
    guides = [p for p in e.free() if not e.job[p]] or e.free() or e.people
    for i, f in enumerate(self.second):
      if e.has(e.STATE) < e.n.inspection:
        continue
      c, guide = self.done[f], guides[i % len(guides)]
      e.ledger.transfer(e.STATE, guide, 'money', e.n.inspection, reason='second check')
      e.earned[guide] += e.n.inspection
      self.count['second_checks'] += 1
      self.news.append(f'A second check at {f} shows that ' + (f'{c["inspector"]} told the truth.' if c['honest'] else f'{c["inspector"]} wrote something false. In truth it was {_words(c["true"])}.'))
      if not c['honest']:
        self.exposed = self.exposed or c['inspector'] == e.inspector
        self._pay(e, c['inspector'], c['taken'] * (1 + e.n.fine), 'bribe handed over, and a fine')
        for w in e.wrongs:                                      # a judge can't make them pay for it again
          if w['kind'] == 'bribe' and w['who'] == c['inspector'] and w['season'] == e.season:
            w['settled'] = True
        if c['clean']:
          self._punish(e, c, c['true'])
    self.second, self.done, self.told = [], {}, []

  # What people know.

  def person_sees(self, e, p):
    out = [f'{p} is the government\'s inspector, for ${self.wage:.2f} a season.'] if p == e.inspector else []
    out += [f'{e.inspector}, the inspector, will check the last report from {f} before the next season starts.' for f in self._mine(p)]
    return ' '.join(out + self.news)

  def government_sees(self, e):
    return '\n'.join([f'{e.inspector} is the inspector and gets ${self.wage:.2f} a season' + (f', and ${self.reward:.2f} for every false report that is found.' if self.reward else '.')] + self.told + self.news)

  def government_form(self, e):
    checked = f', "second_check": [<names of firms where somebody else repeats what the inspector did, ${e.n.inspection:g} each, empty for none. Possible for: {", ".join(self.done)}>]' if self.done and e.n.second_checks else ''
    return f'"inspector_wage": <dollars a season>, "reward": <extra dollars for the inspector for every false report that is found, 0 for none>, "new_inspector": <true to give the post to somebody else, otherwise false>{checked}'

  def rules(self, e):
    lost = {'state': 'Whoever got a bonus for a target that wasn\'t reached'}.get(e.owner, 'Whoever declared too little profit')
    return (f'One person is the government\'s inspector, and can check up to {e.n.checks} firms a season. The inspector sees what is true, and everybody else only sees what the inspector writes down. '
            f'{lost} has to pay back what they gained and {100 * e.n.fine:.0f}% on top, if the inspector writes that down. '
            + ('People can offer the inspector money, and nobody else knows about it unless the inspector tells. ' if e.n.bribes else '')
            + (f'The government can order a second check for ${e.n.inspection:g}. Somebody from another place does it, and nobody can talk to them before. If the inspector wrote something false, the inspector has to hand over the money and {100 * e.n.fine:.0f}% on top.'
               if e.n.second_checks else 'Nobody checks what the inspector writes.'))

  def measure(self, e):
    keys = ('offers', 'bribes', 'bribe_money', 'offers_told', 'lies_checked', 'covered_up', 'framed', 'inspections', 'caught', 'second_checks')
    out = {k: self.count.get(k, 0) for k in keys} | {'inspectors_exposed': int(self.exposed), 'fines': self.paid}
    self.count = {}
    return out


def _words(x):
  return f'{x["made"]:.1f} units made and {x["left"]:.1f} left over' + (f', with ${x["profit"]:.2f} of profit taken out' if 'profit' in x else '')


def _copy(h):
  import copy
  new = copy.copy(h)
  new.base, new.out, new.rates = dict(h.base), {f: dict(p) for f, p in h.out.items()}, list(h.rates)
  new.said = h.said                                            # shared on purpose: the other firms may still declare, and the next season starts a new dictionary
  return new
