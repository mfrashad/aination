"""Models that are too old to be offered by anybody, run on this computer with llama.cpp: GPT-2 (2019) and TinyLlama (2024).

  AINATION_LLAMA=/path/to/llama-server AINATION_MODELS=/path/to/models python -m economy.governor --brain local:gpt2-xl

They can read only 1,024 or 2,048 tokens, and GPT-2 was never taught to follow instructions. So they get only the newest page, and GPT-2 also gets one
example and the first words of the answer. That's more help than any other model gets.
"""
import atexit
import json
import os
import pathlib
import re
import subprocess
import time
import urllib.request

from concordia.language_model import language_model

MODELS = {'gpt2-xl': (1024, True), 'tinyllama-1.1b': (2048, False)}   # what it can read, and whether it only continues text
FIRM = '{"wage": 7, "price": 3, "jobs": 2, "repair": 0, "take_out": 0}'
EXAMPLE = '{"firms": {' + ', '.join(f'"{f}": {FIRM}' for f in ('North Farm', 'South Farm', 'Hill Workshop', 'Lake Workshop')) + '}, "tax": [0, 0, 0], "basic_income": 0, "jobless_pay": 0}'


class Local(language_model.LanguageModel):

  def __init__(self, name):
    self.room, self.only_continues = MODELS[name]
    self.calls, self.cost, self.failed, self.port = 0, 0.0, 0, 18000 + os.getpid() % 1000
    self.server = subprocess.Popen([os.environ['AINATION_LLAMA'], '-m', str(pathlib.Path(os.environ['AINATION_MODELS']) / f'{name}.gguf'), '-c', str(self.room), '-np', '1',
                                    '--port', str(self.port), '--host', '127.0.0.1', '-t', '4'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    atexit.register(self.server.kill)
    for _ in range(120):
      try:
        urllib.request.urlopen(f'http://127.0.0.1:{self.port}/health', timeout=2)
        return
      except OSError:
        time.sleep(1)
    raise RuntimeError('The model did not start.')

  def _post(self, path, body):
    request = urllib.request.Request(f'http://127.0.0.1:{self.port}{path}', json.dumps(body).encode(), {'content-type': 'application/json'})
    return json.loads(urllib.request.urlopen(request, timeout=300).read())

  def sample_text(self, prompt, **unused):
    del unused
    self.calls += 1
    page = prompt.split('[observation]')[-1].split('Exercise:')[0].strip()
    ask = 'The governor answers with the orders for this season, written like this:\n' + EXAMPLE
    build = lambda text: f'{ask}\n\n{text}\n\nThe orders of the governor for this season:\n'
    while len(self._post('/tokenize', {'content': build(page)})['tokens']) > self.room - 290 and len(page) > 100:
      page = page[:int(len(page) * 0.92)]
    if self.only_continues:
      start = '{"firms": {"North Farm": {"wage":'
      text = start + self._post('/completion', {'prompt': build(page) + start, 'n_predict': 230, 'temperature': 0.7, 'cache_prompt': False})['content']
    else:
      text = self._post('/v1/chat/completions', {'messages': [{'role': 'user', 'content': build(page)}], 'max_tokens': 260, 'temperature': 0.7})['choices'][0]['message']['content']
    return json.dumps(salvage(text))

  def sample_choice(self, prompt, responses, *, seed=None):
    raise NotImplementedError


def salvage(text):
  """Whatever can be read as an order counts, even when the JSON around it is broken."""
  out = {'firms': {}}
  for firm in ('North Farm', 'South Farm', 'Hill Workshop', 'Lake Workshop'):
    m = re.search(re.escape(firm) + r'"?\s*:\s*\{([^{}]*)', text)
    if m:
      out['firms'][firm] = {k: float(v) for k, v in re.findall(r'"(wage|price|jobs|robots|repair|take_out)"\s*:\s*\$?(-?\d+(?:\.\d+)?)', m.group(1))}
  m = re.search(r'"tax"\s*:\s*\[([^\]]*)\]', text)
  if m:
    out['tax'] = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', m.group(1))]
  out.update({k: float(v) for k, v in re.findall(r'"(basic_income|jobless_pay)"\s*:\s*\$?(-?\d+(?:\.\d+)?)', text)})
  return out
