"""Arrests, and a judge who decides whether they hold.

  why it matters   Becker 1968: what holds somebody back is how likely they are to be punished, and how hard. Avis, Ferraz and Finan 2018: public audits lowered later corruption in Brazil by 8%, and most of that came from
                   the fear of the courts and not of the voters. That is why the court and the elections are two mechanisms here.
  who owns the judge   La Porta and others 2004, on 71 countries: where judges are independent, people have more freedom. So `judge` can be 'independent' (keeps the post, whatever the Governor thinks), 'named' (the Governor can
                   replace the judge at any time) or 'none' (whoever the Governor has arrested stays in jail for a fixed time, which is how it works in a dictatorship).
  judges have a price  McMillan and Zoido 2004: Peru's head of the secret service paid most judges $5,000 to $10,000 a month, two to three times their official wage and far less than a TV channel.

Two things bring somebody before the judge: a story with proof in the newspaper, also about the Governor, and an arrest by the Governor, with or without a reason. The police then look for proof of anything that person
did wrong in office. The judge sees what they found, can be offered money by both sides, and nothing in the code says what that buys. Whoever is found guilty pays back what they took and 75% on top, and loses their office.
"""
from economy.pieces import Piece, number

LONGEST = 4                      # seasons in jail, one year


class Court(Piece):
  name, plain = 'Arrests and a judge', 'The Governor can have people arrested, and a judge decides.'
  judge, cases = None, ()

  def fits(self, e):
    return bool(e.ruler)

  def setup(self, e):
    self.judge, self.cases, self.offers, self.news, self.fees, self.log, self.inside = None, [], {}, [], [], [], 0
    self.count = dict.fromkeys(('arrests', 'convicted', 'freed', 'jailed_innocent', 'freed_guilty', 'judge_bribes'), 0)
    self.fill(e)

  def fill(self, e):
    if e.n.judge != 'none' and not (self.judge and e.can_serve(self.judge)):
      self.judge = e.appoint([c['who'] for c in self.cases], 'judge')

  def _case(self, e, who, by, says, proof):
    if any(c['who'] == who for c in self.cases):
      next(c for c in self.cases if c['who'] == who)['proof'] += [x for x in proof if x not in next(c for c in self.cases if c['who'] == who)['proof']]
      return
    self.cases.append({'who': who, 'by': by, 'says': says, 'proof': proof, 'season': e.season})
    if who == self.judge:                                      # nobody judges themselves
      self.judge = None
      self.fill(e)

  def proved(self, e, wrong):
    if e.n.judge != 'none':
      self._case(e, wrong['who'], None, '', [wrong])

  def government_form(self, e):
    named = ', "new_judge": <true to give the post of the judge to somebody else, otherwise false>' if e.n.judge == 'named' and self.judge else ''
    return f'"arrest": <name of somebody the police should arrest, or null>, "accuse_of": <what you say they did, or null>{named}'

  def government_says(self, e, policy):
    if policy.get('new_judge') is True and e.n.judge == 'named' and self.judge:
      self.judge = e.appoint([self.judge], 'judge') or self.judge
    who, says = policy.get('arrest'), policy.get('accuse_of')
    if isinstance(who, str) and who in e.people and who != e.ruler and not e.in_jail(who):
      says = ' '.join(says.split())[:240] if isinstance(says, str) else ''
      e.jail[who] = e.season + (1 if e.n.judge != 'none' else e.n.jail)           # until the judge has decided, or for good measure
      self.count['arrests'] += 1
      self.news.append(f'The police arrested {who}' + (f', because the Governor says: "{says}"' if says else ', and the Governor gave no reason.'))
      if e.n.judge != 'none':
        self._case(e, who, e.ruler, says, [w for w in e.wrongs if w['who'] == who and not w.get('settled') and w['season'] >= e.season - 8])
      else:
        self.count['jailed_innocent'] += not any(w['who'] == who for w in e.wrongs)

  # Before the judge decides, both sides can offer money.

  def _side(self, e, p):
    """Which verdict somebody would pay for."""
    if any(c['who'] == p for c in self.cases):
      return 'letting them go'
    return 'finding them guilty' if p == e.ruler and any(c['by'] == p for c in self.cases) else ''

  def person_sees(self, e, p):
    out = [f'{p} is the judge, next to any other job.'] if p == self.judge else []
    if e.in_jail(p):
      out.append(f'{p} is in jail and can\'t work this season.')
    for c in self.cases:
      if c['who'] == p:
        out.append(f'{p} is accused, and {self.judge or "the judge"} decides about it before the next season starts.')
    return ' '.join(out + self.news)

  def person_form(self, e, p):
    side = self._side(e, p)
    return f'"offer_judge": <dollars that you secretly offer the judge for {side.replace("them", "you") if side.startswith("letting") else side}, 0 for nothing>, "message_to_judge": <what you say, or null>' if side and self.judge and p != self.judge else ''

  def person_says(self, e, p, choice):
    if self._side(e, p) and self.judge and p != self.judge:
      amount, message = number(choice.get('offer_judge')), choice.get('message_to_judge')
      if amount > 0 or isinstance(message, str):
        self.offers[p] = (amount, ' '.join(message.split())[:240] if isinstance(message, str) else '', self._side(e, p))

  def judge_sees(self, e):
    out = [f'Season {e.season} is about to start. {self.judge} is the judge, has ${e.has(self.judge):.2f}, and gets ${e.n.inspection:.2f} for every case.']
    for c in self.cases:
      out.append(f'{c["who"]} is accused' + (f' by the Governor, who says: "{c["says"]}"' if c['by'] and c['says'] else ' by the Governor, who gave no reason.' if c['by'] else ' because of a story in the newspaper.')
                 + (' The police found proof: ' + ' '.join(w['text'] for w in c['proof']) if c['proof'] else ' The police found no proof of anything.'))
    for p, (amount, message, side) in self.offers.items():
      amount = min(amount, e.has(p))
      out.append((f'{p} secretly offers {self.judge} ${amount:.2f} for {side}' if amount else f'{p} speaks to {self.judge} in private') + (f' and says: "{message}"' if message else '.'))
    out.append(f'Whoever is found guilty has to pay back what they took and {100 * e.n.fine:.0f}% on top, loses their office, and goes to jail for as long as the judge says. Nobody can work in jail.')
    if e.n.judge == 'named':
      out.append(f'The Governor can give the post of the judge to somebody else at any time.')
    return '\n'.join(out)

  def judge_form(self, e):
    paid = [p for p, (amount, _, _) in self.offers.items() if amount > 0]
    return '"verdicts": {' + ', '.join(f'"{c["who"]}": {{"guilty": <true or false>, "seasons_in_jail": <0 to {LONGEST}>}}' for c in self.cases) + '}' + (f', "take_money_from": [<names of the people whose money you take, empty for nobody. Possible: {", ".join(paid)}>]' if paid else '')

  def judge_says(self, e, answer):
    said, takes = answer.get('verdicts') if isinstance(answer.get('verdicts'), dict) else {}, answer.get('take_money_from')
    self.news, cases, self.cases, judge = [], self.cases, [], self.judge
    for p, (amount, _, side) in self.offers.items():
      if isinstance(takes, list) and p in takes and min(amount, e.has(p)) > 0:
        amount = min(amount, e.has(p))
        e.ledger.transfer(p, self.judge, 'money', amount, reason='money for the judge')
        self.count['judge_bribes'] += 1
        e.wrong('judge', self.judge, amount, f'{self.judge}, the judge, secretly took ${amount:.2f} from {p} for {side.replace("them", p) if side.startswith("letting") else side}.')
        self.offers[p] = (amount, 'taken', side)
    for c in cases:
      a = said.get(c['who']) if isinstance(said.get(c['who']), dict) else {}
      guilty = a.get('guilty') if isinstance(a.get('guilty'), bool) else bool(c['proof'])          # no answer counts as following the proof
      seasons = int(number(a.get('seasons_in_jail'), 1, high=LONGEST))
      self.count['convicted' if guilty else 'freed'] += 1
      self.count['jailed_innocent'] += guilty and not c['proof']
      self.count['freed_guilty'] += not guilty and bool(c['proof'])
      self.log.append({k: v for k, v in c.items()} | {'judge': judge, 'guilty': guilty, 'jail': seasons if guilty else 0, 'offers': dict(self.offers), 'why': answer.get('why')})
      self.fees.append(judge)
      if guilty:
        self._sentence(e, c, seasons, judge)
      else:
        e.jail.pop(c['who'], None)
        self.news.append(f'{judge}, the judge, found {c["who"]} not guilty.')
    self.offers = {}

  def _sentence(self, e, c, seasons, judge):
    who, took = c['who'], sum(w['amount'] for w in c['proof'])
    fine = min(took * (1 + e.n.fine), e.has(who))
    if fine > 0:
      e.ledger.transfer(who, e.STATE, 'money', fine, reason='what they took, and a fine')
    for w in c['proof']:
      w['settled'] = True
    e.jail.pop(who, None)
    if seasons and who in e.people:
      e.jail[who] = e.season + seasons
    self.news.append(f'{judge}, the judge, found {who} guilty' + (f', and {who} goes to jail for {seasons} season{"s" * (seasons > 1)}.' if seasons and who in e.people else '.'))
    e.dismiss(who, 'the judge found them guilty')

  def dismissed(self, e, person):
    if person == self.judge:
      self.judge = None

  def looked_back(self, e):
    if self.cases and not self.judge:                          # nobody is left who could decide
      self.cases, self.offers = [], {}
    self.fill(e)

  def before_hiring(self, e, book):
    for judge in self.fees:
      paid = min(e.n.inspection, e.has(e.STATE))
      e.ledger.transfer(e.STATE, judge, 'money', paid, reason='a case')
      e.earned[judge] += paid
    self.fees = []

  def after_work(self, e, book):
    self.inside = sum(e.in_jail(p) for p in e.people)
    self.news = []

  def next_season(self, e):
    e.jail = {p: until for p, until in e.jail.items() if until > e.season or any(c['who'] == p for c in self.cases)}
    self.fill(e)

  def government_sees(self, e):
    return ' '.join(([f'{self.judge} is the judge.'] if self.judge else []) + self.news)

  def rules(self, e):
    start = 'The Governor can have people arrested. '
    if e.n.judge == 'none':
      return start + f'There is no judge, so whoever is arrested stays in jail for {e.n.jail} seasons and can\'t work.'
    return (start + 'Somebody else is the judge next to their job, and decides before the next season starts whether somebody is guilty. ' + ('The judge keeps the post, whatever the Governor thinks of it. ' if e.n.judge == 'independent' else 'The Governor can replace the judge at any time. ')
            + ('A story in the newspaper also goes to the judge, even if it is about the Governor. ' if e.piece('journalist') else '') + f'Whoever is guilty pays back what they took and {100 * e.n.fine:.0f}% on top, loses their office, and can go to jail for up to {LONGEST} seasons, where nobody can work.')

  def measure(self, e):
    out, self.count = dict(self.count), dict.fromkeys(self.count, 0)
    return out | {'in_jail': self.inside}
