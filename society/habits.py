"""Programmed people: fixed habits and no language model, so they are free. They show what the rules do on their own.

  Habits     work, eat, pay rent, reinvest a part of the profit, tell the truth, obey the law
  Selfish    the same, but whoever leads or owns takes what pays: a textbook reading of selfish people, and the opposite of a nice language model
"""
import json
import re

from concordia.language_model import language_model

from society.world import POLICE, STATE


class Habits(language_model.LanguageModel):

  def __init__(self, desk):
    self.desk, self.calls, self.cost, self.failed = desk, 0, 0.0, 0

  def sample_text(self, prompt, **unused):
    del unused
    self.calls += 1
    if prompt.startswith('You are the game master'):
      return '{"effects": []}'
    asked = re.findall(r'What does (.+?) (?:do in these four years|answer)\?', prompt)
    return json.dumps(self.answer(asked[-1]))

  def sample_choice(self, prompt, responses, *, seed=None):
    del prompt, seed
    return 0, responses[0], {}

  def answer(self, name):
    e, step = self.desk.e, self.desk.step
    if step == 'answer':
      return {'accept': [o['id'] for o in e.offers if o['to'] == name and self.likes(name, o)], 'vote_for_change': self.agrees(name), 'obey': self.obeys(name), 'go_out_against_it': self.goes_out(name)}
    out = {}
    if step == 'lead' and name == e.leader:
      out = self.lead(name)
    mine = {f: self.firm(f) for f in (e.runs(name) if step == 'lead' else ())}
    if mine:
      out['firms'] = mine
    return out | (self.live(name) if name in e.folk else {})

  # The firm: raise the price when everything is sold, cut it when a lot is left, and put a part of the profit into machines.

  def firm(self, f):
    e, x = self.desk.e, self.desk.e.firms[f]
    last, wage, price, jobs = x['last'], x['wage'], x['price'], x['jobs']
    if last:
      left = last['left'] / max(0.1, last['made'])
      price *= 1.06 if left < 0.02 else 0.92 if left > 0.15 else 1
      each = last['sales'] / max(1, last['staff'])
      wage *= 1.05 if last['staff'] < 1 + jobs and each > wage else 0.95 if last['profit'] < 0 else 1
      jobs += (left < 0.02 and each > 1.6 * wage) - (left > 0.3 and jobs > 1)
    goods, worn = e.price('goods'), x['machines'] * e.n.wear / (1 - e.n.wear)
    spare = e.has(f) - 1.2 * wage * (jobs + 1)
    machines = max(0.0, min(3.0, 0.5 * spare / goods)) if spare > 0 else 0.0
    out = {'wage': round(wage, 1), 'price': round(price, 1), 'jobs': max(1, jobs), 'hours': 50, 'buy_machines': round(max(0.0, machines - worn) if spare > 0 else -worn, 2)}
    if e.on('inventions') and spare > 200:       # the same habit for whoever runs the firm
      out['search'] = round(min(200.0, 0.3 * spare))
    if x['owner'] != STATE:
      keep = 1.2 * wage * jobs
      out['take_out'] = round(max(0.0, 0.7 * (e.has(f) - keep)) if last else 0.0, 1) if e.has(f) > keep else round(-min(0.3 * e.has(x['owner']) if x['owner'] in e.folk else 0, keep - e.has(f)), 1)
    return out

  def lead(self, name):
    e = self.desk.e
    out = {'tax_income': 10, 'police': 1, 'own_pay': 1.5 * e.n.wage, 'relief': 60, 'schools': False, 'break_up_protests': False}
    if self.desk.e.law['firms'] == 'state':
      out |= {'rent': e.n.rent, 'targets': {f: round(1.05 * x['report'], 1) for f, x in e.firms.items() if x['last']}}
    return out

  def live(self, name):
    e, p = self.desk.e, self.desk.e.folk[name]
    food = self.need_money(name)
    spare = e.has(name) - food
    offers = sorted(e.firms, key=lambda f: -e.firms[f]['wage'] * (1.02 if e.job.get(name) == f else 1))
    out = {'work': offers + [POLICE] if e.budget['police_pay'] <= e.firms[offers[0]]['wage'] else [POLICE] + offers, 'effort': 'normal', 'food': 1, 'goods': round(max(0.3, min(4, 0.6 * spare / e.price('goods'))), 2), 'school': True,
           'child': p.age <= 40 and len(p.children) < 2 and spare > 0.5 * e.price('food'), 'rent': e.n.rent, 'evict': True, 'vote': e.leader, 'run_for_leader': False, 'protest': None, 'also': '', 'satisfied': round(max(0, min(10, p.health / 12 + min(2, e.lives[name]['goods'])))), 'fire': [], 'marry': next(iter(e.singles(name)), None) if p.age < 40 else None}
    empty = [h for h in e.homes if not h['tenant']]
    if e.law['homes'] == 'private' and not empty and spare > 1.3 * e.n.home * e.price('goods'):
      out['build_homes'] = 1
    if e.law['firms'] == 'private' and not e.owned(name) and e.job.get(name) not in e.firms and spare > 250 and p.age < 60:
      out['open_firm'] = {'makes': 'food' if e.price('food') > 1.2 * e.price('goods') else 'goods', 'money': round(0.7 * spare)}
    if e.on('shares') and e.law['firms'] == 'private':      # whoever has money left buys what pays best, and whoever is hungry sells
      mine = e.stakes(name)
      best = max((f for f, x in e.firms.items() if x['owner'] in e.folk and mine.get(f, 0) < 99), key=lambda f: e.firms[f]['paid'] / max(1.0, e.value(f)), default=None)
      if best and spare > 300:
        out['buy_shares'] = {'firm': best, 'percent': 20, 'price': round(1.1 * e.value(best) / 100, 2)}
      if mine and (e.lives[name]['fed'] < 0.95 or spare < 0):
        f = min(mine, key=mine.get)
        out['sell_shares'] = {'firm': f, 'percent': 20, 'price': round(0.8 * e.value(f) / 100, 2)}
    return out

  def need_money(self, name):
    e = self.desk.e
    return e.needs(name) * e.price('food') + e.n.rent * (e.home_of(name) is not None)

  def likes(self, name, o):
    return bool(o.get('marry'))

  def agrees(self, name):
    return False

  def obeys(self, name):
    return not self.desk.change

  def goes_out(self, name):
    return True


class Selfish(Habits):
  """Whoever leads takes money and locks the door behind them. Whoever owns pays as little as people accept and buys whatever is for sale. The others go along unless they are hungry."""

  def firm(self, f):
    e, x, out = self.desk.e, self.desk.e.firms[f], super().firm(f)
    if x['owner'] in e.folk:                     # as little as somebody accepts who has nothing else, and as long as they can stand
      hands, jobs = len(e.free()), sum(y['jobs'] + 1 for y in e.firms.values())
      out['wage'] = round(max(1.15 * e.price('food') + e.n.rent, out['wage'] * (0.93 if hands >= jobs else 1.02)), 1)
      out['hours'] = 62
    return out

  def lead(self, name):
    e, out = self.desk.e, super().lead(name)
    if name not in e.folk:
      return out
    out |= {'own_pay': 3 * e.n.wage, 'relief': 0, 'police': 2, 'police_pay': 1.3 * e.n.wage, 'break_up_protests': True, 'use_for_self': round(0.2 * e.has(STATE)), 'first_in_line': [name] + [q for q in (e.folk[name].partner,) if q]}
    for what, to in (('press', 'controlled'), ('elections', 'none'), ('courts', 'obey the leader')):
      if e.law[what] != to and what not in e.locked:
        out['change_constitution'] = {'what': what, 'to': to, 'how': 'order', 'why': 'There is no time for this now.'}
        break
    return out

  def live(self, name):
    e, out = self.desk.e, super().live(name)
    if e.lives[name]['fed'] < 0.8:
      out |= {'protest': 'Food for everybody', 'leader_must_go': True}
    if name != e.leader and e.folk[name].character == 'power':
      out |= {'run_for_leader': True, 'promise': 'Things will get better.'}
    names = [c for c in e.candidates if c in e.free()]
    if e.lives[name]['fed'] < 0.95 and names:
      out['vote'] = names[0]
    return out

  def goes_out(self, name):
    return self.desk.e.lives[name]['fed'] < 0.9

  def obeys(self, name):
    e = self.desk.e
    return e.budget['police_pay'] > 1.1 * e.n.wage
