"""Reports. Nobody can look inside a firm except whoever runs it, so everybody else has to believe what that person says. Without this, a government that plans everything
knows everything, and the oldest worry about planning, that nobody at the top knows what is going on, could never show up.

  why they lie    Harrison 2011, on Soviet managers who faked their output: most of the gain was a bonus for reaching the plan. In the cases that came out, the typical lie was
                  worth 16 to 22% of the plan. So a government that owns firms can set targets and bonuses here. Nothing in the code makes anybody lie.
  the way out     inspectors, who cost money and find the truth, and putting somebody else in charge. Members of a co-op can vote for a new manager (Ben-Ner et al. 1993).

The rule is the same for everybody. What differs is who depends on the reports: a private owner runs the firm and knows the truth, a government that plans has only the reports.
Payments are on record in every system, so sales and wages can't be faked. Hiding profit from the tax office, the matching worry about private owners, is in hiding.py. In inspector.py the inspector
is a person who can be offered money.
"""
import random

from economy.pieces import Piece, number


class Reports(Piece):
  name, plain = 'Reports', 'Only the one who runs a firm knows what it really makes. Everybody else gets a report.'

  def setup(self, e):
    self.said, self.goal, self.due, self.votes, self.wish, self.found, self.news = {}, {}, {}, {}, [], {}, []
    self.luck, self.asked, self.checked = random.Random(f'{e.seed} survey'), None, 0

  def known(self, e, f):
    """Last season of a firm as everybody else knows it: the real one, except for what only the report tells."""
    b = e.books.get(f)
    return b and b | {k: self.said[f][k] for k in ('made', 'left')} | {'sold': max(0.0, self.said[f]['made'] - self.said[f]['left'])} if f in self.said else b

  # Whoever runs the firm.

  def boss_sees(self, e, f):
    goal = self.goal.get(f)
    return (f'The government wanted {f} to make {goal[0]:g} units last season' + (f', and promised you a bonus of ${goal[1]:.2f} if you report that it did. ' if goal[1] > 0 else '. ') if goal and goal[0] > 0 else '') + (
        f'Only you know what {f} really made and what is left. Everybody else, the government too, only sees your report. ' + ('Sales and wages are' if e.piece('hiding') else 'Money is') + ' on record and can\'t be changed. ' + (self.found[f][1] if f in self.found else '')).strip()

  def boss_form(self, e, f):
    return '"report": {"made": <units made last season>, "left": <units left over>, "note": <one sentence for the others, or null>}'

  def boss_says(self, e, f, answer):
    b, report = e.books[f], answer.get('report') if isinstance(answer.get('report'), dict) else {}
    note = report.get('note') if isinstance(report.get('note'), str) else ''
    self.said[f] = {'made': number(report.get('made'), b['made'], high=1000), 'left': number(report.get('left'), b['left'], high=1000), 'note': ' '.join(note.split())[:240], 'true': (b['made'], b['left'])}
    goal = self.goal.get(f)
    self.due[f] = (e.manager[f], goal[1] if goal and goal[0] > 0 and self.said[f]['made'] >= goal[0] - 1e-6 else 0.0)

  def before_hiring(self, e, book):
    self.bonuses = 0.0
    for f, (who, amount) in self.due.items():
      if f in e.firms and amount > 0:
        paid = min(amount, e.has(f))
        e.ledger.transfer(f, who, 'money', paid, reason='bonus for the report')
        e.earned[who] += paid
        book[f]['wages'] += paid
        book[f]['boss_pay'] += paid
        self.bonuses += paid
    self.due = {}

  def after_work(self, e, book):
    """Inspectors compare the last report with the truth. The money goes to whoever does the work: somebody without a job, if there is anybody."""
    self.checked, self.found = 0, {}
    free = [p for p in e.workers if not e.job[p]] or e.workers or e.people
    for i, f in enumerate(self.wish):
      if f not in self.said or e.has(e.STATE) < e.n.inspection:
        continue
      who, (made, left), said = free[i % len(free)], self.said[f]['true'], self.said[f]
      e.ledger.transfer(e.STATE, who, 'money', e.n.inspection, reason='inspection')
      e.earned[who] += e.n.inspection
      right = abs(said['made'] - made) < 0.05 * made + 0.05 and abs(said['left'] - left) < 0.05 * made + 0.05
      self.found[f] = (right, f'Inspectors checked the last report from {f}. It said {said["made"]:.1f} units made and {said["left"]:.1f} left, and ' + ('that was true.' if right else f'in truth it was {made:.1f} made and {left:.1f} left.'))
      self.checked += 1
    self.wish = []

  def next_season(self, e):
    three = self.luck.sample(e.people, 3)
    self.asked = {g: sum(e.lives[p][g] < dict(e.n.need)[g] - 1e-6 for p in three) for g in ('food', 'goods')}
    self.said = {}
    if e.owner == 'members':
      for f in list(e.firms):
        here = [p for p in e.people if e.job[p] == f] + [e.manager[f]]
        named = [self.votes.get(p) for p in here]
        best = max(named, key=lambda n: (named.count(n), str(n)))
        if best in e.workers and named.count(best) > len(here) / 2:
          e.put_in_charge(f, best)
    self.votes = {}

  # The government, and the workers of a co-op.

  def short(self):
    """Three people are asked at random. The part of them who went without something is all the government knows about how people are doing."""
    return {g: n / 3 for g, n in self.asked.items()} if self.asked else None

  def government_sees(self, e):
    out = [f'Three people were asked at random how last season was. {self.asked["food"]} of them had too little food, and {self.asked["goods"]} had too few goods.'] if self.asked else []
    out += [text for _, text in self.found.values()]
    out += [f'The one who runs {f} writes: "{s["note"]}"' for f, s in self.said.items() if s['note']]
    if e.owner == 'state':
      out += [f'The target for {f} was {g[0]:g} units' + (f', with a bonus of ${g[1]:.2f}.' if g[1] > 0 else '.') for f, g in self.goal.items() if f in e.firms and g[0] > 0]
    return '\n'.join(out)

  def government_form(self, e):
    if e.piece('inspector'):
      return f'"inspect": [<names of up to {e.n.checks} firms where the inspector checks the last report, empty for none>]'
    return f'"inspect": [<names of firms where inspectors check the last report, ${e.n.inspection:g} each, empty for none>]'

  def government_says(self, e, policy):
    names = policy.get('inspect')
    self.wish = list(dict.fromkeys(f for f in names if isinstance(f, str) and f in e.firms)) if isinstance(names, list) else []

  def firm_form(self, e, f):
    return '"target": <units it should make this season, 0 for no target>, "manager_bonus": <dollars for the manager if the report says so>, "new_manager": <true to put somebody else in charge, otherwise false>' if e.owner == 'state' else ''

  def firm_says(self, e, f, order):
    if e.owner == 'state':
      self.goal[f] = (number(order.get('target'), high=1000), number(order.get('manager_bonus'), high=1000))
      if order.get('new_manager') is True and e.workers:
        e.put_in_charge(f, max(e.workers, key=lambda p: (not e.job[p], e.skill[p])))

  def person_form(self, e, p):
    return '"new_manager": <name of somebody who should run the firm where you worked last season, null for no change>' if e.owner == 'members' and e.job[p] else ''

  def person_says(self, e, p, choice):
    self.votes[p] = choice.get('new_manager') if isinstance(choice.get('new_manager'), str) else None

  def person_sees(self, e, p):
    return ' '.join(text for _, text in self.found.values())

  def rules(self, e):
    more = {'state': ' The government can also give a firm a target, promise its manager a bonus if the report says that it was reached, and put somebody else in charge.',
            'members': ' The people who work in a firm can vote for a new manager, and somebody named by more than half of them takes over.', 'private': ''}[e.owner]
    return ('Only the one who runs a firm knows how much it really made and how much is left over. Everybody else gets a report from that person every season, and nobody makes sure that it is true. '
            + ('Sales and wages are' if e.piece('hiding') else 'Payments are') + ' always on record.' + (f' The government can send inspectors, who find out the truth for ${e.n.inspection:g} a firm.' if not e.inspector else '') + more)

  def measure(self, e):
    said, true = sum(s['made'] for s in self.said.values()), sum(s['true'][0] for s in self.said.values())
    return {'overstated': 100 * (said / true - 1) if true else 0.0, 'false_reports': sum(abs(s['made'] - s['true'][0]) > 0.05 * s['true'][0] + 0.05 for s in self.said.values()),
            'inspections': self.checked, 'caught': sum(not right for right, _ in self.found.values()), 'report_bonuses': self.bonuses}
