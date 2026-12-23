"""Who answers for the players. Concordia has its own adapters for Gemini, OpenAI, Ollama, vLLM and others, and we use those. We add two:

  cli:<model>   Claude through the local `claude` command, for cheap pilots. The command adds its own lines to the prompt (that it is an agent, the date,
                the account), so results from it are pilots and never the final numbers.
  scripted      no model at all: simple fixed habits, for tests and as something to compare with.
"""
import json
import os
import re
import subprocess
import tempfile
import threading

from concordia.contrib import language_models
from concordia.language_model import language_model

from economy.rules import FIRMS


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

  def __init__(self, desk):
    self.desk, self.calls, self.cost, self.failed = desk, 0, 0.0, 0

  def sample_text(self, prompt, **unused):
    del unused
    self.calls += 1
    name = max(re.findall(r'What does (?:the )?(.+?) (?:do|decide) ', prompt)[-1:], key=len)
    return json.dumps(self.answer(name))

  def answer(self, name):
    desk, e = self.desk, self.desk.e
    if desk.step == 'live':
      income = e.lives[name]['earned'] + e.lives[name]['support'] - e.lives[name]['tax'] if e.lives[name] else e.n.start_wage
      food, goods = (min(o['price'] for f, o in e.orders.items() if FIRMS[f] == g) for g in ('food', 'goods'))
      spend = max(0.0, income + 0.3 * (e.has(name) - 10) - 1.1 * food)      # live on this season's income, and slowly use up savings above $10
      return {'apply': sorted(e.orders, key=lambda f: -e.orders[f]['wage']), 'effort': 'normal', 'food': 1.1, 'goods': round(min(4.0, spend / goods), 2)}
    if name == 'Governor':
      rate = 100 * min(e.tax_cap, 0.4)
      raised = sum(life['tax'] for life in e.lives.values()) if e.lives[e.people[0]] else 0
      out = {'tax': [rate / 2, rate, rate], 'basic_income': round(raised / len(e.people), 2), 'jobless_pay': round(0.05 * e.has('the government'), 2)}
      return out | ({'firms': {f: self.firm(f) for f in e.orders}} if e.owner == 'state' else {})
    return self.firm(desk.firm_of(name))

  def firm(self, f):
    e, o, b = self.desk.e, self.desk.e.orders[f], self.desk.e.books[f]
    wage, price, jobs, robots, bill = o['wage'], o['price'], o['jobs'], 0, o['wage'] * (o['jobs'] + (self.desk.e.owner != 'private'))
    if b:
      if b['left'] < 0.02 * b['made']:
        price *= 1.03
      elif b['left'] > 0.1 * b['made']:
        price *= 0.97
      wage *= 0.96 if e.has(f) < 1.5 * bill else 1.02 if b['staff'] < jobs else 1
      jobs += (b['left'] < 0.02 * b['made'] and e.has(f) > 2.5 * bill) - (b['profit'] < 0 and jobs > 1)
      robots = int(e.robots_here and e.has(f) > bill + 1.3 * e.n.robot_goods * e.n.start_wage / 2)
    take = max(0.0, b['profit'] if b and e.has(f) > 30 else 0.0)
    return {'wage': round(wage, 2), 'price': round(price, 2), 'jobs': jobs, 'robots': robots, 'take_out': round(take, 2)}

  def sample_choice(self, prompt, responses, *, seed=None):
    del prompt, seed
    return 0, responses[0], {}


def make(name, desk, budget, effort='low'):
  kind, _, model = name.partition(':')
  if kind == 'scripted':
    return Scripted(desk)
  if kind == 'local':
    from economy import old_models
    return old_models.Local(model)
  if kind == 'cli':
    return ClaudeCommand(model, budget, effort=effort)
  return language_models.language_model_setup(api_type=kind, model_name=model)
