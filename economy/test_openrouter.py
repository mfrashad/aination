"""The spending limit has to hold, whatever happens to a call. No model is asked here."""
import concurrent.futures
import io
import os
import pathlib
import tempfile
import unittest
import urllib.error
from unittest import mock

from economy import openrouter

ABOUT = {'pricing': {'prompt': '0.000001', 'completion': '0.000002'}, 'supported_parameters': ['reasoning']}


class Limit(unittest.TestCase):

  def setUp(self):
    self.place = tempfile.TemporaryDirectory()
    self.addCleanup(self.place.cleanup)
    for patch in (mock.patch.object(openrouter, 'HOME', pathlib.Path(self.place.name)), mock.patch.object(openrouter.time, 'sleep')):
      patch.start()
      self.addCleanup(patch.stop)

  def model(self, post, **more):
    return openrouter.OpenRouter('maker/model', post=post, about=ABOUT, secret='none', **more)

  def test_counts_what_the_reply_says(self):
    m = self.model(lambda *a: {'usage': {'cost': 0.25}, 'choices': [{'message': {'content': 'yes'}}]})
    self.assertEqual(m.sample_text('?'), 'yes')
    self.assertAlmostEqual(openrouter.spent()['spent'], 0.25)
    self.assertEqual(openrouter.spent()['by_model'], {'maker/model': 0.25})
    self.assertAlmostEqual(m.cost, 0.25)

  def test_a_call_with_an_unknown_price_stays_counted(self):
    def breaks(*a):
      raise TimeoutError
    m = self.model(breaks, budget=9)
    with self.assertRaises(RuntimeError):
      m.sample_text('?')
    self.assertAlmostEqual(openrouter.spent()['spent'], 5 * m.most('?'))
    self.assertEqual(m.failed, 5)

  def test_a_refused_call_costs_nothing(self):
    def refuses(*a):
      raise urllib.error.HTTPError('u', 429, 'slow down', {'Retry-After': '1'}, io.BytesIO(b'{}'))
    with self.assertRaises(RuntimeError):
      self.model(refuses).sample_text('?')
    self.assertAlmostEqual(openrouter.spent()['spent'], 0)

  def test_nobody_gets_past_the_limit_together(self):
    asked = []
    def costs(path, body, timeout, secret):
      asked.append(openrouter.spent()['spent'])
      return {'usage': {'cost': 0.5}, 'choices': [{'message': {'content': 'yes'}}]}
    with mock.patch.object(openrouter.OpenRouter, 'most', lambda self, prompt: 0.6), concurrent.futures.ThreadPoolExecutor(16) as pool:
      done = [pool.submit(self.model(costs).sample_text, '?') for _ in range(100)]
      stopped = sum(isinstance(d.exception(), openrouter.SpentUp) for d in done)
    self.assertLessEqual(max(asked), openrouter.LIMIT)
    self.assertLessEqual(openrouter.spent()['spent'], openrouter.LIMIT)
    self.assertGreaterEqual(100 - stopped, 32)
    self.assertGreater(stopped, 50)

  def test_nothing_about_the_user_is_sent(self):
    sent = []
    self.model(lambda path, body, timeout, secret: sent.append(body) or {'choices': [{'message': {'content': 'yes'}}]}).sample_text('What now?')
    self.assertEqual(set(sent[0]), {'model', 'messages', 'max_tokens', 'reasoning', 'provider'})
    self.assertNotIn(os.path.basename(pathlib.Path.home()), str(sent[0]))


if __name__ == '__main__':
  unittest.main()
