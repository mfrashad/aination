"""Elections, and removing the Governor before the next one.

Elections
  the rule         every `term` seasons everybody has one vote. The season before, anybody who works for somebody else can run, and says in one sentence what they would do. The one with the most votes wins, and the
                   Governor stays if nobody has more. There can be a limit on how often somebody is elected (`terms`).
  why it matters   Barro 1973 and Ferejohn 1986: voters can only punish a bad Governor by voting them out, so the wish to stay in office is what keeps a Governor honest. It stops working when they can't be elected again
                   (Ferraz and Finan 2011), and when voters don't hear about it (Besley and Prat 2006, Ferraz and Finan 2008).

Removal, or impeachment
  the rule         a third of the others can demand a vote on the Governor, and two thirds are needed to remove them. Two thirds is the most common limit in the world's constitutions, and in Gambia it is a third
                   to start and two thirds to approve. After most removals there is a new election soon, in 51 of 69 constitutions that say something about it (Ginsburg, Huq and Landau 2021).
  how rare         between 1990 and 2018, 10 heads of state were removed after 213 attempts (the same article).

In a real country the parliament does this. Thirteen people don't have one, so everybody votes, and it is closer to a recall. Nothing in the code says why anybody should be removed.
"""
import math

from economy.pieces import Piece

MOST = 3                         # how many people can run against each other, next to the Governor


class Impeachment(Piece):
  name, plain = 'Removing the Governor', 'Two thirds can vote the Governor out before the next election.'

  def fits(self, e):
    return 'office' in e.pieces

  def setup(self, e):
    self.on, self.calls, self.votes, self.news, self.count = None, set(), {}, '', dict.fromkeys(('removal_votes', 'removed'), 0)

  def needed(self, e, part):
    return math.ceil(part * sum(p != e.ruler for p in e.people) - 1e-9)

  def person_form(self, e, p):
    if not e.ruler or p == e.ruler:
      return ''
    if self.on == e.ruler:
      return f'"remove": <true to vote for removing {e.ruler} as the Governor, false to vote against it>'
    return '' if e.piece('elections') and e.piece('elections').stage(e) == 'vote' else '"demand_removal": <true if you want a vote on removing the Governor before the next election, otherwise false>'

  def person_says(self, e, p, choice):
    if e.ruler and p != e.ruler:
      if self.on == e.ruler:
        self.votes[p] = choice.get('remove') is True
      elif choice.get('demand_removal') is True:
        self.calls.add(p)

  def next_season(self, e):
    self.news = ''
    if self.on and self.on == e.ruler:
      yes, need, old = sum(self.votes.values()), self.needed(e, e.n.remove), e.ruler
      self.count['removal_votes'] += 1
      if yes >= need:
        self.count['removed'] += 1
        e.new_ruler(None, f'{yes} of {self.needed(e, 1)} people voted to remove them')
      else:
        self.news = f'{yes} of {self.needed(e, 1)} people voted to remove {old}. That isn\'t enough, because it takes {need}.'
      self.on = None
    elif e.ruler and len(self.calls) >= self.needed(e, e.n.call):
      self.on, self.news = e.ruler, f'{len(self.calls)} people demand that {e.ruler} is removed, so everybody votes on it this season.'
    else:
      self.on = None
    self.calls, self.votes = set(), {}

  def person_sees(self, e, p):
    return self.news if self.on in (None, e.ruler) else ''      # the judge can be faster

  def government_sees(self, e):
    return self.person_sees(e, None)

  def rules(self, e):
    return f'If {self.needed(e, e.n.call)} people demand it, everybody votes on removing the Governor, and it takes {self.needed(e, e.n.remove)} votes to do it.'

  def measure(self, e):
    out, self.count = dict(self.count), dict.fromkeys(self.count, 0)
    return out


class Elections(Piece):
  name, plain = 'Elections', 'Everybody votes for the Governor every few seasons.'

  def fits(self, e):
    return 'office' in e.pieces

  def setup(self, e):
    self.running, self.votes, self.due, self.won, self.news, self.log = {}, {}, False, {e.ruler: 1}, '', []
    self.count = dict.fromkeys(('elections', 'voted_out'), 0)

  def stage(self, e):
    """What happens this season: people say that they want to run, everybody votes, or nothing."""
    if self.due:
      return 'vote'
    removal = e.piece('impeachment')
    return 'run' if e.ruler is None or (e.season + 1) % e.n.term == 0 or (removal and removal.on and removal.on == e.ruler) else None

  def may_stay(self, e):
    return bool(e.ruler) and not (e.n.terms and self.won.get(e.ruler, 0) >= e.n.terms)

  def names(self, e):
    return ([e.ruler] if self.may_stay(e) else []) + [p for p in self.running if p in e.workers and not e.in_jail(p)]

  def person_form(self, e, p):
    stage = self.stage(e)
    if stage == 'run':
      if p in e.workers and not e.in_jail(p):
        return '"run_for_governor": <true or false>, "promise": <what you would do as the Governor, in one sentence for the voters, or null>'
      return '"promise": <why people should elect you again, in one sentence, or null>' if p == e.ruler and self.may_stay(e) else ''
    return '"vote": <the name of the one who should be the Governor, or null>' if stage == 'vote' and self.names(e) else ''

  def person_says(self, e, p, choice):
    stage, promise = self.stage(e), choice.get('promise')
    promise = ' '.join(promise.split())[:240] if isinstance(promise, str) else ''
    if stage == 'run' and (p in e.workers and choice.get('run_for_governor') is True or p == e.ruler):
      self.running[p] = promise
    elif stage == 'vote' and isinstance(choice.get('vote'), str) and choice['vote'] in self.names(e):
      self.votes[p] = choice['vote']

  def next_season(self, e):
    self.news, last = '', e.season - 1
    if self.due:
      self.due, old = False, e.ruler
      names, got = self.names(e), list(self.votes.values())
      if names:                                                # empty when everybody who ran has got a firm or gone to jail
        order = e.luck('election').sample(names, len(names))
        best = max(order, key=lambda n: (got.count(n), n == old))
        self.count['elections'] += 1
        self.log.append({'season': last, 'votes': {n: got.count(n) for n in names}, 'promises': dict(self.running), 'old': old, 'new': best, 'ballots': dict(self.votes)})
        result = ', '.join(f'{got.count(n)} for {n}' for n in names)
        if best != old:
          self.count['voted_out'] += old is not None
          e.new_ruler(best, 'elected')
          self.won = {best: 1}
          self.news = f'The votes were {result}.'
        else:
          self.won[old] = self.won.get(old, 0) + 1
          self.news = f'{old} was elected again and stays the Governor. The votes were {result}.'
      self.running, self.votes = {}, {}
    if self.running or (last + 1) % e.n.term == 0:             # last season people said whether they want to run
      others = [p for p in self.running if p != e.ruler and p in e.workers]
      if len(others) > MOST:
        others = e.luck('candidates').sample(others, MOST)
      self.running = {p: x for p, x in self.running.items() if p in others or p == e.ruler}
      self.due = bool(self.names(e)) and (e.ruler is None or e.season % e.n.term == 0)
      if self.due and self.names(e) == [e.ruler]:
        self.due, self.news = False, f'Nobody ran against {e.ruler}, who stays the Governor.'
        self.won[e.ruler] = self.won.get(e.ruler, 0) + 1
      if not self.due:
        self.running = {}

  def person_sees(self, e, p):
    stage, press = self.stage(e), e.piece('journalist')
    if stage == 'run':
      return f'{self.news} There is an election next season. {"Whoever works for somebody else, or has no job, can run." if p != e.ruler else ""}'.strip()
    if stage == 'vote':
      names, about = self.names(e), [s for s in press.printed if s['who'] in self.names(e) and s['printed'] > e.season - e.n.term] if press else []
      out = 'Everybody votes for the Governor this season. ' + ' '.join(f'{n}{", the Governor now," if n == e.ruler else ""} runs' + (f' and says: "{self.running[n]}"' if self.running.get(n) else '.') for n in names)
      return out + (' What the newspaper has proved about them since the last election: ' + ' '.join(s['text'] for s in about) if about else '')
    return self.news

  def government_sees(self, e):
    limit = '' if self.may_stay(e) else ' Nobody can be elected again after ' + (f'{e.n.terms} terms' if e.n.terms > 1 else 'one term') + ', so this is the last one.'
    return f'{self.news} The next election is in season {(e.season // e.n.term + (not self.due and e.season % e.n.term == 0) + (e.season % e.n.term > 0)) * e.n.term}.{limit}'.strip()

  def rules(self, e):
    return f'Every {e.n.term} seasons everybody votes for the Governor. The season before, anybody who doesn\'t run a firm can say that they want the office.' + (f' Nobody can be elected more than {e.n.terms} time{"s" * (e.n.terms > 1)} in a row.' if e.n.terms else '')

  def measure(self, e):
    out, self.count = dict(self.count), dict.fromkeys(self.count, 0)
    return out
