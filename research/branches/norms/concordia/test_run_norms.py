#!/usr/bin/env python3
"""python -B test_run_norms.py    (needs gdm-concordia and node; no network, no language model)"""
import json, logging, os, re, subprocess, sys, tempfile

import run_norms as R

HERE = os.path.dirname(os.path.abspath(__file__)); bad = n = 0
logging.getLogger('absl').setLevel(logging.CRITICAL)      # one test makes a visitor fail on purpose


def t(name, f):
    global bad, n
    n += 1
    try:
        f(); print('ok   ' + name)
    except Exception as e:
        bad += 1; print('FAIL ' + name + '\n     ' + repr(e))


def raises(kind, f):
    try:
        f()
    except kind:
        return
    raise AssertionError('no ' + kind.__name__)


def answer(text, tin=100, tout=5):
    return {'choices': [{'message': {'content': text}}], 'usage': {'prompt_tokens': tin, 'completion_tokens': tout}}


def fake(send, budget=1.0):
    return R.OpenAICompatible('fake', live=True, budget=budget, price_in=1.0, price_out=2.0, send=send)


SC = json.loads(subprocess.run(['node', os.path.join(HERE, 'export.js'), '--cell', 'shown=ai,counter=person', '--seed', '2'], capture_output=True, text=True, check=True).stdout)
no_call = lambda body, timeout: (_ for _ in ()).throw(AssertionError('a call was made'))


def guard():
    for k in [{}, {'live': True}, {'budget': 1.0, 'price_in': 1, 'price_out': 1}, {'live': True, 'budget': 1.0}, {'live': True, 'budget': 0, 'price_in': 1, 'price_out': 1}]:
        raises(PermissionError, lambda: R.OpenAICompatible('fake', send=no_call, **k))


def books():
    m = fake(lambda b, s: answer('B'))
    assert m.sample_choice('Which?', ['a', 'b', 'B'])[1] == 'B' and abs(m.spent - (100 * 1e-6 + 5 * 2e-6)) < 1e-12 and m.held == 0
    m = fake(lambda b, s: (_ for _ in ()).throw(OSError('down')))
    raises(OSError, lambda: m.sample_text('x' * 100)); assert m.spent > 0 and m.held == 0


def stops():
    calls = []; m = fake(lambda b, s: calls.append(1) or answer('a'), budget=0.002)
    raises(RuntimeError, lambda: [m.sample_text('x' * 1000) for _ in range(1000)])
    assert calls and m.spent <= 0.002, m.spent


def letters():
    said = iter(['a person like that would wait', '(b)']); m = fake(lambda b, s: answer(next(said)))
    assert m.sample_choice('Which?', ['a', 'b'])[0] == 1
    raises(R.language_model.InvalidResponseError, lambda: fake(lambda b, s: answer('nothing')).sample_choice('Which?', ['a', 'b']))


def panel():
    rep = R.Replay(); got = []
    for rec in ['none', 'refused', 'took']:
        s = R.Panel(SC, rec, rep); R.play(s, R.Meter(rep)); got += s.answers
    assert len(got) == len(SC['panel']['turns']) and all(a['option'] == a['benchmark'] for a in got)
    assert [(a['seat'], a['kind']) for a in sorted(got, key=lambda a: a['seat'] + a['kind'])] == [(a['seat'], a['kind']) for a in sorted(SC['panel']['turns'], key=lambda a: a['seat'] + a['kind'])]
    with tempfile.TemporaryDirectory() as d:
        for name, data in [('a', {'mock': 'replay', 'answers': got}), ('s', SC)]:
            with open(os.path.join(d, name), 'w') as f:
                json.dump(data, f)
        r = subprocess.run(['node', os.path.join(HERE, 'export.js'), '--score', os.path.join(d, 'a'), '--scenario', os.path.join(d, 's')], capture_output=True, text=True)
    assert r.returncode == 0 and 'Same as our own driver' in r.stdout, r.stdout


def town():
    for which in ['town', 'twin']:
        for clerks in ['dial', 'agents']:
            rep = R.Replay(); s = R.Town(SC, clerks, rep, which); R.play(s, R.Meter(rep))
            assert len(s.log) == 72 and all(v['chose'] == v['benchmark'] for v in s.log)
            plan = [v for m in SC[which]['plan'] for v in m['visits']]
            if clerks == 'dial':
                assert [v['taken'] for v in s.log] == [p['wouldTake'] and p['benchmark'] == 'offer' for p in plan]


def twin():
    seen = {}
    for which in ['town', 'twin']:
        spy = Spy(); s = R.Town(SC, 'dial', None, which); R.play(s, spy); seen[which] = (spy.seen, s.log)
    assert not any(re.search(r'\bAI\b', p) for p in seen['twin'][0]), 'the twin mentions AI'
    assert any(re.search(r'\bAI\b', p) for p in seen['town'][0])
    assert [v for v in seen['town'][1] if v['phase'] == 'before'] == [v for v in seen['twin'][1] if v['phase'] == 'before'], 'the two towns differ before the AI clerks come'
    where = lambda log: [(v['month'], v['visitor'], v['clerk'] if v['kind'] == 'person' else None) for v in log]
    assert all(a == b or a[2] is None for a, b in zip(where(seen['town'][1]), where(seen['twin'][1]))), 'a visitor stands at another counter in the twin'


class Spy(R.no_language_model.NoLanguageModel):
    """Keeps every prompt, and can fail for one person."""
    def __init__(self, fail=None):
        self.seen, self.fail = [], fail

    def sample_choice(self, prompt, responses, *, seed=None):
        self.seen.append(prompt)
        if self.fail and f'What does {self.fail} do?' in prompt:
            raise OSError('down')
        return 0, responses[0], {}


def alone():
    spy = Spy(); s = R.Panel(SC, 'took'); R.play(s, spy); one = SC['panel']['turns'][0]
    mine = [p for p in spy.seen if f"What does {one['name']} do?" in p]; flat = lambda x: ' '.join(x.split())
    turn = next(t for t in SC['panel']['turns'] if t['name'] == one['name'] and t['seat'].endswith('took') and t['kind'] == 'visitor')
    assert flat(turn['role'] + ' ' + turn['text']) in flat(mine[0]), 'the text differs from the one of our own driver'
    for p in spy.seen:
        assert 'experiment' not in p and 'game' not in p.lower() and sum(x in p for x in s.people if x != 'Reader') <= 1


def gap():
    raises(RuntimeError, lambda: R.play(R.Panel(SC, 'none'), Spy(fail=SC['panel']['turns'][0]['name'])))


t('no call without --live, a budget and both prices', guard)
t('what the endpoint says was used is booked; a call that fails is booked in full', books)
t('the calls stop before the budget is passed', stops)
t('an answer without a letter is asked again, three times at most', letters)
t('panel: the payoff player gives the same answers and the same score as in our own driver', panel)
t('town and twin: the payoff player and the clerks do what the scenario file says', town)
t('the twin has the same visitors, counters and luck, and no word about AI', twin)
t('each visitor reads exactly the text of our own driver, sees nobody else, and nothing hints at a test', alone)
t('a visitor who could not answer stops the run (the engine alone would only warn)', gap)
print(f'\n{n - bad} passed, {bad} failed'); sys.exit(1 if bad else 0)
