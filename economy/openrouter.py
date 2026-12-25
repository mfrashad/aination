"""Models from other makers, open ones above all, through OpenRouter: --brain openrouter:<maker>/<model>

  python -m economy.openrouter            what this project has spent so far, and what the key says

The key is read from OPENROUTER_API_KEY, or from ~/.config/aination/openrouter.key. It never belongs into this folder.

All runs of this project together may spend LIMIT dollars. Every call first sets aside the most it could cost, in one file that all processes share, and puts back what it
didn't need. If a call breaks off and nobody knows what it cost, the whole amount stays counted. So the sum in the file can be too high, but not too low.
"""
import contextlib
import fcntl
import json
import os
import pathlib
import threading
import time
import urllib.error
import urllib.request

from concordia.language_model import language_model

LIMIT = 20.0                       # dollars, for the whole project and not for one run
HOME = pathlib.Path(os.environ.get('AINATION_OPENROUTER', pathlib.Path.home() / '.config' / 'aination'))
API = 'https://openrouter.ai/api/v1'
ROOM = 6000                        # the most tokens one answer may have, thinking included
DEARER = 1.5                       # we don't use anybody who asks for more than this times the listed price


class SpentUp(RuntimeError):
  """The project has no money left for this call."""


@contextlib.contextmanager
def _book():
  """The shared file, locked while somebody writes in it."""
  HOME.mkdir(parents=True, exist_ok=True, mode=0o700)
  with open(HOME / 'openrouter-spent.json', 'a+') as f:
    fcntl.flock(f, fcntl.LOCK_EX)
    f.seek(0)
    book = json.loads(f.read() or '{"spent": 0.0, "calls": 0, "by_model": {}}')
    yield book
    f.seek(0)
    f.truncate()
    f.write(json.dumps(book, indent=1))
    f.flush()


def spent():
  with _book() as book:
    return book


def hold(dollars):
  with _book() as book:
    if book['spent'] + dollars > LIMIT:
      raise SpentUp(f'${book["spent"]:.2f} of ${LIMIT:.0f} are spent or set aside, and this call could cost ${dollars:.4f}.')
    book['spent'] += dollars


def settle(model, held, cost):
  with _book() as book:
    book['spent'] += cost - held
    book['calls'] += 1
    book['by_model'][model] = book['by_model'].get(model, 0.0) + cost


def key():
  found = os.environ.get('OPENROUTER_API_KEY') or ((HOME / 'openrouter.key').read_text() if (HOME / 'openrouter.key').exists() else '')
  if not found.strip():
    raise RuntimeError(f'No OpenRouter key. Put it into {HOME / "openrouter.key"} or into OPENROUTER_API_KEY.')
  return found.strip()


def _ask(path, body=None, timeout=240, secret=None):
  head = {'content-type': 'application/json'} | ({'authorization': f'Bearer {secret}'} if secret else {})
  with urllib.request.urlopen(urllib.request.Request(API + path, json.dumps(body).encode() if body else None, head), timeout=timeout) as reply:
    return json.loads(reply.read())


def models():
  """The public list with prices, fetched once a day."""
  file = HOME / 'openrouter-models.json'
  if not file.exists() or time.time() - file.stat().st_mtime > 86400:
    HOME.mkdir(parents=True, exist_ok=True, mode=0o700)
    part = file.with_suffix(f'.{os.getpid()}')
    part.write_text(json.dumps(_ask('/models')))
    part.replace(file)
  return {m['id']: m for m in json.loads(file.read_text())['data']}


class OpenRouter(language_model.LanguageModel):

  # The same instruction Concordia gives to chat models in its OpenAI adapter, and the same as for Claude.
  SYSTEM = 'You always continue input provided by the user and you never repeat what the user already said.'

  def __init__(self, model, budget=1.0, at_once=8, effort='low', post=_ask, about=None, secret=None):
    self.model, self.budget, self.effort, self.post, self.secret = model, budget, effort, post, secret
    self.calls, self.cost, self.failed = 0, 0.0, 0
    self._lock, self._room = threading.Lock(), threading.Semaphore(at_once)
    about = about or models()[model]
    self.price = tuple(float(about['pricing'][k]) for k in ('prompt', 'completion'))
    self.thinks = 'reasoning' in (about.get('supported_parameters') or [])

  def most(self, prompt):
    """The most a call can cost. No common text has more tokens than half its letters."""
    return DEARER * (self.price[0] * (len(prompt) / 2 + 200) + self.price[1] * ROOM)

  def body(self, prompt):
    out = {'model': self.model, 'messages': [{'role': 'system', 'content': self.SYSTEM}, {'role': 'user', 'content': prompt}], 'max_tokens': ROOM}
    if self.thinks:
      out['reasoning'] = {'effort': self.effort}
    if any(self.price):
      out['provider'] = {'max_price': {'prompt': DEARER * self.price[0] * 1e6, 'completion': DEARER * self.price[1] * 1e6}}
    return out

  def sample_text(self, prompt, *, timeout=240, **unused):
    del unused
    problem = None
    for attempt in range(5):
      if self.cost >= self.budget:
        raise RuntimeError(f'The budget of ${self.budget} is used up.')
      held, wait = self.most(prompt), 0
      hold(held)
      cost, text = held, None                    # until we know better
      try:
        with self._room:
          reply = self.post('/chat/completions', self.body(prompt), max(timeout, 240), self.secret or key())
        cost = (reply.get('usage') or {}).get('cost')
        cost = held if cost is None else float(cost)
        text = ((reply.get('choices') or [{}])[0].get('message') or {}).get('content')
        problem = reply.get('error') or 'an empty answer'
      except urllib.error.HTTPError as e:        # refused before it was answered, so it costs nothing
        cost, problem, wait = 0.0, f'{e.code} {e.read()[:300]!r}', float(e.headers.get('Retry-After') or 2 ** attempt)
        if e.code in (400, 401, 402, 403, 404):     # 402: no credits left on the account
          settle(self.model, held, cost)
          raise RuntimeError(f'{self.model}: {problem}') from None
      except (OSError, ValueError) as e:         # nobody knows whether it was paid for
        problem, wait = repr(e), 2 ** attempt
      settle(self.model, held, cost)
      with self._lock:
        self.calls += 1
        self.cost += cost
        self.failed += not text
      if text:
        return text
      time.sleep(min(wait, 60))
    raise RuntimeError(f'{self.model} did not answer after five tries: {problem}')

  def sample_choice(self, prompt, responses, *, seed=None):
    del seed
    for _ in range(5):
      answer = self.sample_text(prompt + '\nRespond EXACTLY with one of the following strings:\n' + '\n'.join(responses)).strip()
      if answer in responses:
        return responses.index(answer), answer, {}
    raise language_model.InvalidResponseError('No valid choice after five tries.')


if __name__ == '__main__':
  now = spent()
  print(f'counted here: ${now["spent"]:.4f} of ${LIMIT:.0f}, {now["calls"]} calls', {k: round(v, 4) for k, v in now['by_model'].items()})
  told = _ask('/key', secret=key())['data']
  print('the key says:', {k: told.get(k) for k in ('usage', 'limit', 'limit_remaining')})
