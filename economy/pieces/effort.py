"""Hard work is tiring. Without this, working hard costs nobody anything, and the oldest worry about equal pay, that people stop trying, could never show up.

  how tiring    the AI Economist, coin_minus_labor_cost: tiredness grows with labour to a fixed power. The power fits a labour supply elasticity of 0.54 (Chetty et al. 2011).
                That rest is worth 20 points of 100 is our own choice, the same as in our first village. Change it before you believe a result that depends on it.
  who notices   Shapiro and Stiglitz 1984: somebody who takes it easy is only noticed some of the time, and can lose the job for it.

The rule is the same for everybody. What differs is who gains when a slacker goes: an owner who keeps the profit, members who share it, or a manager who gets the same
wage anyway. The code says nothing about what any of them does with that. In real co-ops the evidence is mixed: Blanchard, Burdin and Dean 2025 found that members of big
co-ops in Uruguay took more sick leave once it was paid better, while most studies find co-ops at least as productive as other firms.
"""
import math
import random

from economy.pieces import Piece, number

SEEN = {'easy': 'took it easy', 'hard': 'worked hard'}


def tiredness(labour, power, points):
  """What work costs somebody, as in the AI Economist."""
  return points * labour ** power


class Effort(Piece):
  name, plain = 'Tiring work', 'Working hard makes people tired, and whoever runs the firm only sees some of it.'

  def setup(self, e):
    self.luck, self.seen, self.gone, self.bonus, self.paid, self.next = random.Random(f'{e.seed} seen'), {}, {}, {}, {}, {}
    self.staff = {}

  def rest(self, e, p):
    """How rested somebody is after the season, from 0 to 1. Whoever runs a firm works at a normal pace, and so do the inspector and the Governor."""
    labour = dict(e.n.effort)
    if e.in_jail(p):
      return 0.0
    if e.job[p] or p in e.home():
      done = labour[e.choices[p]['effort']]
    else:
      done = labour['normal'] if e.boss_of(p) or p in (e.inspector, e.ruler) else 0.0
    return 1 - tiredness(done / max(labour.values()), e.n.tired, 1)

  def life(self, e, p, got):
    """What the season was worth to somebody, as (needs, comfort, rest). Together at most 100 points."""
    need, (a, b, c) = dict(e.n.need), e.n.points
    met = 0.6 * min(1, got['food'] / need['food']) + 0.4 * min(1, got['goods'] / need['goods'])
    extra = sum(max(0.0, got[g] - need[g]) for g in need)
    return a * met, 0.0 if e.in_jail(p) else b * (1 - math.exp(-extra)), c * self.rest(e, p)

  def before_hiring(self, e, book):
    self.gone, self.next = self.next, {}

  def after_work(self, e, book):
    lucky = {p: self.luck.random() < e.n.noticed for p in e.people}     # drawn for everybody, so that the same people are seen whatever anybody chooses
    self.staff = {f: [p for p in e.workers if e.job[p] == f] for f in e.firms}
    self.seen = {f: {p: e.choices[p]['effort'] for p in names if lucky[p]} for f, names in self.staff.items()}

  def after_sales(self, e, book):
    self.paid = {}
    for f in e.firms:
      for p in [p for p, effort in self.seen[f].items() if effort == 'hard']:
        extra = min(self.bonus.get(f, 0.0), e.has(f))
        if extra > 0:
          e.ledger.transfer(f, p, 'money', extra, reason='bonus')
          e.earned[p] += extra
          book[f]['wages'] += extra
          self.paid[p] = extra

  def after_tax(self, e, book):
    self.lives = {p: self.life(e, p, {g: e.has(p, g) for g in ('food', 'goods')}) for p in e.people}

  # What people know and decide.

  def rules(self, e):
    a, b, c = e.n.points
    r = {k: c - tiredness(v / max(dict(e.n.effort).values()), e.n.tired, c) for k, v in e.n.effort}
    return (f'Somebody who takes it easy does {100 * dict(e.n.effort)["easy"]:.0f}% of the usual work, and somebody who works hard {100 * dict(e.n.effort)["hard"]:.0f}%. But work is tiring. What a season is worth to most people can be put on a scale '
            f'from 0 to 100: up to {a:g} points for having the food and goods they need, up to {b:g} for comfort, which is everything beyond that, and up to {c:g} for rest. Rest is worth {r["easy"]:.0f} points after easy work, '
            f'{r["normal"]:.0f} after normal work, {r["hard"]:.0f} after hard work, and {c:g} without any work. Whoever runs a firm notices only about {100 * e.n.noticed:.0f}% of the time who took it easy or worked hard. '
            'They can send somebody away for the season, and a firm can promise a bonus to those who are seen working hard.')

  def boss_sees(self, e, f):
    seen = self.seen.get(f)
    if seen is None or not self.staff.get(f):
      return ''
    words = [f'{p} {SEEN[x]}' for p, x in seen.items() if x in SEEN]
    unsure = [p for p in self.staff[f] if p not in seen]
    return (f'The people who worked there last season: {", ".join(self.staff[f])}. You noticed that {" and ".join(words)}. ' if words else f'The people who worked there last season: {", ".join(self.staff[f])}. You noticed nothing unusual about their work. ') + (
        f'You couldn\'t tell how hard {" and ".join(unsure)} worked.' if unsure else '')

  def boss_form(self, e, f):
    return '"send_away": [<names of people who can\'t work there this season, empty for nobody>]'

  def boss_says(self, e, f, answer):
    names = answer.get('send_away')
    self.next[f] = [p for p in names if isinstance(p, str) and p in e.workers] if isinstance(names, list) else []

  def firm_sees(self, e, f):
    return f'It pays a bonus of ${self.bonus[f]:.2f} to whoever is seen working hard.' if self.bonus.get(f) else ''

  def firm_form(self, e, f):
    return '"bonus": <extra dollars for everybody who is seen working hard, 0 for none>'

  def firm_says(self, e, f, order):
    self.bonus[f] = number(order.get('bonus'), self.bonus.get(f, 0.0), high=1000)

  def person_sees(self, e, p):
    out = []
    if e.lives[p]:
      a, b, c = self.lives[p]
      out.append(f'Last season was worth {a + b + c:.0f} of 100 points to {p}: {a:.0f} of {e.n.points[0]:g} for what they need, {b:.0f} of {e.n.points[1]:g} for comfort and {c:.0f} of {e.n.points[2]:g} for rest.')
    if self.paid.get(p):
      out.append(f'{p} was seen working hard and got a bonus of ${self.paid[p]:.2f}.')
    for f, names in self.next.items():
      if names:
        out.append(f'{" and ".join(names)} can\'t work at {f} this season, because the one who runs it sent them away.')
    offers = [f'{f} ${self.bonus[f]:.2f}' for f in e.firms if self.bonus.get(f)]
    return ' '.join(out + ([f'Bonus for whoever is seen working hard: {", ".join(offers)}.'] if offers else []))

  def measure(self, e):
    effort = dict(e.n.effort)
    done = [effort[e.choices[p]['effort']] for names in self.staff.values() for p in names]
    total = [sum(x) for x in self.lives.values()]
    return {'life': sum(total) / len(total), 'effort': 100 * sum(done) / len(done) if done else None, 'slackers': sum(x < 1 for x in done), 'sent_away': sum(len(x) for x in self.gone.values()), 'bonuses': sum(self.paid.values())}
