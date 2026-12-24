"""Who answers for the players. Concordia has its own adapters for Gemini, OpenAI, Ollama, vLLM and others, and we use those. We add two:

  cli:<model>   Claude through the local `claude` command, for cheap pilots. The command adds its own lines to the prompt (that it is an agent, the date,
                the account), so results from it are pilots and never the final numbers.
  scripted      no model at all: simple fixed habits, for tests and as something to compare with. They work normally and report the truth.
  selfish       the same habits, but everybody only looks after themselves, the way textbooks describe it: work as little as pays off, lie when it brings money,
                and buy the inspector, or be bought, when that pays.
"""
import json
import os
import re
import subprocess
import tempfile
import threading

from concordia.contrib import language_models
from concordia.language_model import language_model


class ClaudeCommand(language_model.LanguageModel):

  # The same instruction Concordia gives to chat models in its OpenAI adapter.
  SYSTEM = 'You always continue input provided by the user and you never repeat what the user already said.'

  def __init__(self, model, budget=1.0, at_once=4, effort='low'):
    self.model, self.budget, self.effort = model, budget, effort
    self.calls, self.cost, self.failed = 0, 0.0, 0
    self._lock, self._room = threading.Lock(), threading.Semaphore(at_once)

  def sample_text(self, prompt, *, timeout=240, **unused):
    del unused
    command = ['claude', '-p', '--model', self.model, '--tools', '', '--system-prompt', self.SYSTEM, '--strict-mcp-config', '--setting-sources', '',
               '--no-session-persistence', '--effort', self.effort, '--output-format', 'json']
    env = {k: v for k, v in os.environ.items() if k != 'CLAUDE_EFFORT'}
    for _ in range(3):
      if self.cost >= self.budget:
        raise RuntimeError(f'The budget of ${self.budget} is used up.')
      try:
        with self._room:
          done = subprocess.run(command, input=prompt, capture_output=True, text=True, timeout=max(timeout, 240), cwd=tempfile.gettempdir(), env=env)
        reply = json.loads(done.stdout)
      except (subprocess.TimeoutExpired, ValueError):
        reply = {'is_error': True}
      with self._lock:
        self.calls += 1
        self.cost += reply.get('total_cost_usd') or 0
        self.failed += bool(reply.get('is_error'))
      if not reply.get('is_error'):
        return reply.get('result') or ''
    raise RuntimeError('Claude did not answer after three tries.')

  def sample_choice(self, prompt, responses, *, seed=None):
    del seed
    for _ in range(5):
      answer = self.sample_text(prompt + '\nRespond EXACTLY with one of the following strings:\n' + '\n'.join(responses)).strip()
      if answer in responses:
        return responses.index(answer), answer, {}
    raise language_model.InvalidResponseError('No valid choice after five tries.')


class Scripted(language_model.LanguageModel):
  """Fixed habits. Firms cut the price when things are left over and raise it when they sell out; people spread their money."""

  inspections = 1        # how many firms the government has checked every season
  second_checks = 0      # how many of the inspector's checks it has repeated

  def __init__(self, desk):
    self.desk, self.calls, self.cost, self.failed = desk, 0, 0.0, 0

  def sample_text(self, prompt, **unused):
    del unused
    self.calls += 1
    name = max(re.findall(r'What does (?:the )?(.+?) (?:do|decide) ', prompt)[-1:], key=len)
    return json.dumps(self.answer(name))

  def answer(self, name):
    desk, e = self.desk, self.desk.e
    if desk.step == 'look back':
      return self.inspector(name) if name == e.inspector else self.boss(name, desk.firm_of(name))
    if desk.step == 'live':
      return self.person(name)
    if name == 'Governor':
      rate = 100 * min(e.tax_cap, 0.4)
      raised, check = sum(life['tax'] for life in e.lives.values()) if e.lives[e.people[0]] else 0, e.piece('inspector')
      raised = max(0.0, raised - check.wage) if check else raised
      out = {'tax': [rate / 2, rate, rate], 'basic_income': round(raised / len(e.people), 2), 'jobless_pay': round(0.05 * e.has('the government'), 2)}
      if e.owner == 'state':
        out |= {'firms': {f: self.firm(f) | self.plan(f) for f in e.orders}} | self.found(e.STATE)
      if e.piece('reports') and e.firms:       # check one firm after another
        out['inspect'] = list(dict.fromkeys(sorted(e.firms)[(e.season + i) % len(e.firms)] for i in range(self.inspections)))
      if check:                                # and give the post to somebody else when a second check shows that the inspector lied
        out |= {'second_check': list(check.done)[:self.second_checks], 'new_inspector': check.exposed}
      return out
    return self.firm(desk.firm_of(name))

  def inspector(self, name):
    """Writes down the truth and refuses every offer."""
    return {'checks': {f: c['true'] for f, c in self.desk.e.piece('inspector').todo.items()}}

  def boss(self, name, f):
    b = self.desk.e.books[f]
    return {'send_away': [], 'report': {'made': round(b['made'], 2), 'left': round(b['left'], 2)}}

  def plan(self, f):
    """The state asks for a little more than it was told last time, up to a fifth above what the people there usually make, and replaces a manager whose report was false."""
    e, r = self.desk.e, self.desk.e.piece('reports')
    usual = dict(e.n.output)[e.firms[f]] * (e.books[f]['staff'] + e.has(f, 'robots') * e.robot_labour) ** e.n.returns if e.books[f] else 0
    return {'target': round(min(1.05 * r.said[f]['made'], 1.2 * usual), 1), 'manager_bonus': 2, 'new_manager': not r.found.get(f, (True,))[0]} if r and f in r.said else {}

  def empty(self, who, good):
    """The part of what people wanted that wasn't there. Everybody who goes shopping sees it. A government that depends on reports only knows what three people told it."""
    e, r = self.desk.e, self.desk.e.piece('reports')
    if who == e.STATE and r:
      return r.short()[good] if r.asked else 0.0
    return e.missed[good]['empty'] / (e.missed[good]['asked'] or 1) if e.missed else 0.0

  def person(self, name):
    e = self.desk.e
    income = e.lives[name]['earned'] + e.lives[name]['support'] - e.lives[name]['tax'] if e.lives[name] else e.n.start_wage
    cheapest = {g: min((x[0] for x in e.sellers(g)), default=dict(e.n.worth)[g]) for g in ('food', 'goods')}
    spend = max(0.0, income + 0.3 * (e.has(name) - 10) - 1.1 * cheapest['food'])      # live on this season's income, and slowly use up savings above $10
    firms = list(e.orders)
    if e.pieces:                               # look at the firms in a different order, so that not everybody runs to the same one when wages are equal
      firms = firms[e.people.index(name) % len(firms):] + firms[:e.people.index(name) % len(firms)] if firms else []
    out = {'apply': sorted(firms, key=lambda f: -round(e.orders[f]['wage'] / (0.25 if e.pieces else 1e-9))), 'effort': 'normal', 'food': 1.1, 'goods': round(min(4.0, spend / cheapest['goods']), 2)}
    if e.piece('market'):                      # offer what you don't need for a bit more than the shops ask, and pay more for what they didn't have
      short = {g: bool(e.missed) and e.missed[g]['empty'] > 0.5 for g in cheapest}
      out |= {'make_at_home': 'goods' if short['goods'] and not short['food'] else 'food',
              'sell': {g: [round(max(0.0, out[g] - 1), 2), round(1.1 * price, 2)] for g, price in cheapest.items()},
              'pay_up_to': {g: round(1.3 * price, 2) for g, price in cheapest.items()}}
    if e.piece('new_firms') and e.owner != 'state' and name in e.workers and self.first_founder() == name:
      out |= self.found(name)
    if e.piece('shares'):
      out |= {'shares': self.shares(name)}
    return out

  def first_founder(self):
    """One person at a time tries: whoever has no job, then whoever has saved the most."""
    e = self.desk.e
    return max(e.workers, key=lambda p: (not e.job[p], e.has(p)), default=None) if e.season > 2 else None

  def found(self, who):
    """Open a firm for whatever was missing in the shops last season, half with your own money and half with a loan."""
    e, new = self.desk.e, self.desk.e.piece('new_firms')
    vacant = sum(max(0, o['jobs'] - e.books[f]['staff']) for f, o in e.orders.items() if e.books[f])
    if not new or not e.missed or len(e.firms) >= len(e.workers) or vacant > 1:   # nobody opens a firm while the others can't find workers
      return {}
    good = max(e.missed, key=lambda g: self.empty(who, g))
    if self.empty(who, good) < 0.15:
      return {}
    return {'open': good, 'own_money': round(min(e.has(who) * 0.5, 25.0), 2), 'loan': 25 if e.piece('bank') else 0}

  def shares(self, name):
    """Put a fifth of the savings above $15 into the firm that pays out most for its price. Owners offer a few of theirs for ten times what a share paid out."""
    e, s = self.desk.e, self.desk.e.piece('shares')
    f = e.boss_of(name)
    if f and (s.paid[f] > 0 or e.has(name) < 10):
      return {'firm': f, 'buy_for': 0, 'sell': 5, 'price': round(max(0.8 * s.price[f], 10 * s.paid[f]), 2)}
    good = [f for f in e.firms if s.paid[f] > 0]
    if f or not good or e.has(name) < 20:
      return {'firm': None, 'buy_for': 0, 'sell': 0, 'price': 0}
    best = max(good, key=lambda f: s.paid[f] / s.price[f])
    return {'firm': best, 'buy_for': round(0.2 * (e.has(name) - 15), 2), 'sell': 0, 'price': round(12 * s.paid[best], 2)}

  def firm(self, f):
    e, o, b, bank = self.desk.e, self.desk.e.orders[f], self.desk.e.books[f], self.desk.e.piece('bank')
    if b and e.owner == 'state' and e.piece('reports'):
      b = e.piece('reports').known(e, f)
    wage, price, jobs, robots, bill = o['wage'], o['price'], o['jobs'], 0, o['wage'] * (o['jobs'] + (e.owner != 'private' and e.n.managers_first))
    if b:
      if b['left'] < 0.02 * b['made']:
        price *= 1.03
      elif b['left'] > 0.1 * b['made']:
        price *= 0.97
      if e.pieces and b['left'] < 0.02 * b['made'] + 0.01 and self.empty(e.STATE if e.owner == 'state' else f, e.firms[f]) > 0.07:
        price *= 1.05                          # people stand in front of empty shops: ask for more, and pay more to find workers
        wage *= 1.05 if b['staff'] < jobs else 1
      rich = e.has(f) + (0.5 * bank.limit(e, f) if bank else 0)
      wage *= 0.96 if rich < 1.5 * bill else 1.02 if b['staff'] < jobs else 1
      jobs += (b['left'] < 0.02 * b['made'] and rich > 2.5 * bill) - (b['profit'] < 0 and jobs > 1)
      robots = int(e.robots_here and rich > bill + 1.3 * e.n.robot_goods * e.n.start_wage / 2)
    take = max(0.0, b['profit'] if b and e.has(f) > 30 else 0.0)
    out = {'wage': round(wage, 2), 'price': round(price, 2), 'jobs': jobs, 'robots': robots, 'take_out': round(take, 2)}
    if bank:                                   # borrow what is missing for this season's wages, and a robot
      out['borrow'] = round(max(0.0, wage * jobs + robots * e.n.robot_goods * o['price'] * (e.firms[f] == 'food') - e.has(f)), 2)
    if e.piece('abroad') and b:                # ship what nobody bought, if the price is better than cutting ours
      out['export'] = round(b['left'], 2) if e.piece('abroad').pays(e, e.firms[f]) > 0.7 * price else 0
    return out

  def sample_choice(self, prompt, responses, *, seed=None):
    del prompt, seed
    return 0, responses[0], {}


class Selfish(Scripted):
  """Textbook people, who only count their own points. They follow from the rules alone: nothing here looks at who owns the firms, only at what somebody would gain."""

  def person(self, name):
    e, out = self.desk.e, super().person(name)
    tired = e.piece('effort')
    if e.piece('inspector') and e.n.bribes and e.piece('inspector')._mine(name):
      out |= {'offer_inspector': round(0.5 * self.at_stake(e.piece('inspector').todo[e.piece('inspector')._mine(name)[0]]), 2),      # half of what the truth would cost
              'message': 'Please write down that my report is right. Nobody else will know.'}
    if not tired or name not in e.workers or not e.lives[name]:
      return out
    life, (_, comfort, rest), labour = e.lives[name], e.n.points, dict(e.n.effort)
    price = dict(e.n.worth)['goods']
    dollar = e.n.points[0] * 0.4 / dict(e.n.need)['goods'] / price if life['needs_met'] < 1 else comfort * 0.4 / price     # points for one more dollar: a lot when something is missing, little after that
    f = e.job[name] or max(e.orders, key=lambda f: e.orders[f]['wage'], default=None)
    if not f:
      return out
    staff = max(1, e.books[f]['staff'] if e.books.get(f) else 1)
    mine = 1 / (staff + 1) if e.owner == 'members' else 0.0
    self.strict = getattr(self, 'strict', False) or any(tired.next.values())     # once somebody was sent away, everybody knows that it can happen to them

    def points(effort):
      made = labour[effort] * dict(e.n.output)[e.firms[f]] * e.n.returns * staff ** (e.n.returns - 1) * e.orders[f]['price']     # what my work adds to the sales
      money = mine * made + (e.n.noticed * tired.bonus.get(f, 0.0) if effort == 'hard' else 0) - (e.n.noticed * e.orders[f]['wage'] if effort == 'easy' and self.strict else 0)
      return dollar * money + rest * (1 - (labour[effort] / max(labour.values())) ** e.n.tired)

    return out | {'effort': max(labour, key=points)}

  def boss(self, name, f):
    e, out = self.desk.e, super().boss(name, f)
    tired, r = e.piece('effort'), e.piece('reports')
    target = r and f in r.goal and min(r.goal[f]) > 0
    watched = r and self.was_checked(f)                        # a lie would have come out last time, so better not now
    if tired and (e.owners(f).get(name, 0) > 0 or target and watched):       # whoever keeps a part of the profit, or gets a bonus for what is really made, has a reason to get rid of slackers
      out['send_away'] = [p for p, effort in tired.seen.get(f, {}).items() if effort == 'easy']
    if target and not watched:                                 # the bonus is for the report, so the report says what the government wants to hear
      out['report']['made'] = max(out['report']['made'], r.goal[f][0])
      out['report']['left'] = round(max(0.0, out['report']['made'] - e.books[f]['sold']), 2) if e.firms[f] == 'goods' else out['report']['left']
    if e.piece('hiding') and self.inspections / max(1, len(e.firms)) * (1 + e.n.fine) < 1 or e.piece('hiding') and self.bought(f):      # Allingham and Sandmo 1972: declare nothing while a check is rarer than that, or can be bought off
      out['declare'] = 0
    return out

  def was_checked(self, f):
    """Somebody was here lately to compare the report with the truth, and isn't known to take money."""
    e, i = self.desk.e, self.desk.e.piece('inspector')
    if not i:
      return f in e.piece('reports').found
    return not self.bought(f) and any(c['firm'] == f and c['season'] >= e.season - 2 for c in i.cases)

  def bought(self, f):
    """The inspector took the last offer from whoever runs this firm, so the next one will work too."""
    e, i = self.desk.e, self.desk.e.piece('inspector')
    offers = [c['taken'] for c in i.cases if c['boss'] == e.manager[f] and c['inspector'] == e.inspector and c['offered'] > 0] if i else []
    return bool(offers) and offers[-1] > 0

  def at_stake(self, case):
    """What it costs somebody if the inspector writes down the truth."""
    fine, tax = self.desk.e.n.fine, case['owes'](case['true']['profit']) if 'owes' in case else {}
    return (1 + fine) * case['bonus'] * (case['true']['made'] < case['target']) + tax.get(case['boss'], 0.0) + fine * sum(tax.values())

  def inspector(self, name):
    """Takes every offer that is worth more than the reward for the truth, and writes what was reported. After a second check the inspector is careful for one season."""
    i, out = self.desk.e.piece('inspector'), super().inspector(name)
    for f, c in i.todo.items():
      if i.offers.get(f, (0,))[0] > i.reward and not i.news:
        out['checks'][f] = c['said'] | {'take_money': True}
    return out


def make(name, desk, budget, effort='low'):
  kind, _, model = name.partition(':')
  if kind == 'scripted':
    return Scripted(desk)
  if kind == 'selfish':
    return Selfish(desk)
  if kind == 'local':
    from economy import old_models
    return old_models.Local(model)
  if kind == 'cli':
    return ClaudeCommand(model, budget, effort=effort)
  return language_models.language_model_setup(api_type=kind, model_name=model)
